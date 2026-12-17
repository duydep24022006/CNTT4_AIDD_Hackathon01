package com.pawcare.service;

import com.pawcare.dto.CreateStayRequest;
import com.pawcare.dto.RescheduleHistoryResponse;
import com.pawcare.dto.RescheduleRequest;
import com.pawcare.dto.RescheduleResponse;
import com.pawcare.exception.ApiException;
import com.pawcare.model.KennelType;
import com.pawcare.model.RescheduleLog;
import com.pawcare.model.Stay;
import com.pawcare.model.StayStatus;
import com.pawcare.repository.RescheduleLogRepository;
import com.pawcare.repository.StayRepository;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StayService {

  public static final int MAX_CAPACITY_PER_TYPE = 4;
  public static final int MAX_RESCHEDULE_LIMIT = 2;
  private static final DateTimeFormatter STRICT_DATE_FORMATTER =
      DateTimeFormatter.ofPattern("uuuu-MM-dd").withResolverStyle(ResolverStyle.STRICT);

  private final StayRepository stayRepository;
  private final RescheduleLogRepository rescheduleLogRepository;
  private final LocalDate today;

  public StayService(
      StayRepository stayRepository,
      RescheduleLogRepository rescheduleLogRepository,
      @Value("${pawcare.today:2026-12-20}") String configuredToday) {
    this.stayRepository = stayRepository;
    this.rescheduleLogRepository = rescheduleLogRepository;
    this.today = parseStrictDate(configuredToday, "pawcare.today");
  }

  public LocalDate getToday() {
    return today;
  }

  public List<Stay> listStays(String rawPetName, String rawStatus) {
    String petNameFilter = normalizeOptionalText(rawPetName);
    StayStatus statusFilter = null;
    if (rawStatus != null && !rawStatus.trim().isEmpty()) {
      String trimmedStatus = rawStatus.trim();
      try {
        statusFilter = StayStatus.valueOf(trimmedStatus);
      } catch (IllegalArgumentException ex) {
        throw new ApiException(
            HttpStatus.BAD_REQUEST,
            "Invalid status '" + trimmedStatus + "'. Allowed values: BOOKED, CANCELLED, COMPLETED");
      }
    }
    return stayRepository.findByFilters(petNameFilter, statusFilter);
  }

  @Transactional
  public Stay createStay(CreateStayRequest request) {
    if (request == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Request body is required");
    }

    String petName = requireNonBlank(request.petName(), "petName");
    String ownerName = requireNonBlank(request.ownerName(), "ownerName");
    KennelType kennelType = parseKennelType(request.kennelType());
    LocalDate checkInDate = parseStrictDate(request.checkInDate(), "checkInDate");

    if (checkInDate.isBefore(today)) {
      throw new ApiException(
          HttpStatus.BAD_REQUEST,
          "checkInDate cannot be before system date (" + today + ")");
    }

    if (request.nights() == null || request.nights() < 1 || request.nights() > 30) {
      throw new ApiException(
          HttpStatus.BAD_REQUEST,
          "nights must be an integer between 1 and 30");
    }

    long usedCapacity =
        stayRepository.countByCheckInDateAndKennelTypeAndStatus(
            checkInDate, kennelType, StayStatus.BOOKED);
    if (usedCapacity >= MAX_CAPACITY_PER_TYPE) {
      throw new ApiException(
          HttpStatus.CONFLICT,
          "Kennel type " + kennelType + " is at full capacity (" + MAX_CAPACITY_PER_TYPE + ") on " + checkInDate);
    }

    Stay stay = new Stay();
    stay.setPetName(petName);
    stay.setOwnerName(ownerName);
    stay.setKennelType(kennelType);
    stay.setCheckInDate(checkInDate);
    stay.setNights(request.nights());
    stay.setTotalPrice(kennelType.getPricePerNight() * request.nights());
    stay.setStatus(StayStatus.BOOKED);
    stay.setRescheduleCount(0);
    stay.setTotalFee(0);
    stay.setDiscount(0);

    return stayRepository.save(stay);
  }

  @Transactional
  public Stay cancelStay(Long stayId) {
    Stay stay = findStayOrThrow(stayId);
    if (stay.getStatus() != StayStatus.BOOKED) {
      throw new ApiException(
          HttpStatus.CONFLICT,
          "Only BOOKED stays can be cancelled (current status: " + stay.getStatus() + ")");
    }
    stay.setStatus(StayStatus.CANCELLED);
    return stayRepository.save(stay);
  }

  @Transactional
  public RescheduleResponse rescheduleStay(Long stayId, RescheduleRequest request) {
    Stay stay = findStayOrThrow(stayId);
    if (stay.getStatus() != StayStatus.BOOKED) {
      throw new ApiException(
          HttpStatus.CONFLICT,
          "Only BOOKED stays can be rescheduled (current status: " + stay.getStatus() + ")");
    }

    if (request == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "Request body is required");
    }
    LocalDate newDate = parseStrictDate(request.newDate(), "newDate");
    if (newDate.isBefore(today)) {
      throw new ApiException(
          HttpStatus.BAD_REQUEST,
          "newDate cannot be before system date (" + today + ")");
    }
    if (newDate.equals(stay.getCheckInDate())) {
      throw new ApiException(
          HttpStatus.BAD_REQUEST,
          "newDate must be different from current checkInDate (" + stay.getCheckInDate() + ")");
    }

    if (stay.getRescheduleCount() >= MAX_RESCHEDULE_LIMIT) {
      throw new ApiException(
          HttpStatus.CONFLICT,
          "Maximum reschedule limit (" + MAX_RESCHEDULE_LIMIT + ") reached for stay #" + stayId);
    }

    LocalDate oldDate = stay.getCheckInDate();
    long daysBefore = ChronoUnit.DAYS.between(today, oldDate);
    if (daysBefore < 0) {
      throw new ApiException(
          HttpStatus.CONFLICT,
          "Cannot reschedule a stay whose check-in date (" + oldDate + ") is before TODAY (" + today + ")");
    }

    long usedCapacity =
        stayRepository.countByCheckInDateAndKennelTypeAndStatus(
            newDate, stay.getKennelType(), StayStatus.BOOKED);
    if (usedCapacity >= MAX_CAPACITY_PER_TYPE) {
      throw new ApiException(
          HttpStatus.CONFLICT,
          "Kennel type " + stay.getKennelType() + " is at full capacity (" + MAX_CAPACITY_PER_TYPE + ") on " + newDate);
    }

    int fee;
    if (daysBefore >= 3) {
      fee = 0;
    } else if (daysBefore >= 1) {
      fee = (int) Math.round(stay.getTotalPrice() * 0.15);
    } else {
      fee = (int) Math.round(stay.getTotalPrice() * 0.30);
    }

    stay.setCheckInDate(newDate);
    stay.setRescheduleCount(stay.getRescheduleCount() + 1);
    stay.setTotalFee(stay.getTotalFee() + fee);
    Stay savedStay = stayRepository.save(stay);

    rescheduleLogRepository.save(
        new RescheduleLog(savedStay.getId(), oldDate, newDate, (int) daysBefore, fee, today));
    List<RescheduleLog> history = rescheduleLogRepository.findByStayIdOrderByIdAsc(savedStay.getId());

    return new RescheduleResponse(savedStay, fee, history);
  }

  public RescheduleHistoryResponse getRescheduleHistory(Long stayId) {
    Stay stay = findStayOrThrow(stayId);
    List<RescheduleLog> history = rescheduleLogRepository.findByStayIdOrderByIdAsc(stayId);
    return new RescheduleHistoryResponse(stay, history);
  }

  protected Stay findStayOrThrow(Long stayId) {
    return stayRepository.findById(stayId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Stay not found: " + stayId));
  }

  protected LocalDate parseStrictDate(String rawDate, String fieldName) {
    if (rawDate == null || rawDate.trim().isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " is required (YYYY-MM-DD)");
    }
    String trimmed = rawDate.trim();
    try {
      return LocalDate.parse(trimmed, STRICT_DATE_FORMATTER);
    } catch (DateTimeParseException ex) {
      throw new ApiException(
          HttpStatus.BAD_REQUEST,
          fieldName + " must be a valid calendar date in YYYY-MM-DD format: " + trimmed);
    }
  }

  private KennelType parseKennelType(String rawKennelType) {
    String trimmed = requireNonBlank(rawKennelType, "kennelType");
    try {
      return KennelType.valueOf(trimmed);
    } catch (IllegalArgumentException ex) {
      throw new ApiException(
          HttpStatus.BAD_REQUEST,
          "Invalid kennelType '" + trimmed + "'. Allowed values: SMALL, LARGE");
    }
  }

  private String requireNonBlank(String value, String fieldName) {
    if (value == null || value.trim().isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " must not be blank");
    }
    return value.trim();
  }

  private String normalizeOptionalText(String value) {
    if (value == null) {
      return null;
    }
    String trimmed = value.trim();
    return trimmed.isEmpty() ? null : trimmed;
  }
}
