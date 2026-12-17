package com.pawcare.dto;

import java.time.LocalDate;

public record DailyReportResponse(
    LocalDate date,
    CapacityReport capacity,
    RevenueReport revenue
) {
  public record KennelCapacity(int used, int available, int max) {}

  public record CapacityReport(KennelCapacity small, KennelCapacity large) {}

  public record RevenueReport(
      int completedCount,
      int baseRevenue,
      int totalRescheduleFee,
      int totalDiscount,
      int netRevenue
  ) {}
}
