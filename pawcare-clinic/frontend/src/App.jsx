import { useCallback, useEffect, useState } from "react";

const INITIAL_FORM = {
  petName: "",
  ownerName: "",
  kennelType: "SMALL",
  checkInDate: "2026-12-24",
  nights: 2,
};

function formatVnd(amount) {
  const num = Number(amount || 0);
  return num.toLocaleString("vi-VN") + " VND";
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    const message = (data && data.error) || `HTTP ${res.status}`;
    throw new Error(message);
  }
  return data;
}

export default function App() {
  const [today, setToday] = useState("...");
  const [stays, setStays] = useState([]);
  const [loadingStays, setLoadingStays] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [statusFilter, setStatusFilter] = useState("");
  const [petNameFilter, setPetNameFilter] = useState("");
  const [reportDate, setReportDate] = useState("2026-12-26");
  const [dailyReport, setDailyReport] = useState(null);
  const [banner, setBanner] = useState(null);

  // Active action panels
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [completeTarget, setCompleteTarget] = useState(null);
  const [loyaltyCode, setLoyaltyCode] = useState("");
  const [historyPanel, setHistoryPanel] = useState(null);

  const loadStays = useCallback(async (petName = "", status = "") => {
    setLoadingStays(true);
    try {
      const params = new URLSearchParams();
      if (petName !== "") params.set("petName", petName);
      if (status !== "") params.set("status", status);
      const query = params.toString();
      const data = await apiRequest(`/api/stays${query ? `?${query}` : ""}`);
      setStays(Array.isArray(data) ? data : []);
    } catch (err) {
      setBanner({ type: "err", text: `Lỗi tải danh sách đơn: ${err.message}` });
    } finally {
      setLoadingStays(false);
    }
  }, []);

  const loadDailyReport = useCallback(async (dateValue) => {
    try {
      const params = new URLSearchParams();
      if (dateValue) params.set("date", dateValue);
      const data = await apiRequest(`/api/reports/daily?${params.toString()}`);
      setDailyReport(data);
    } catch (err) {
      setDailyReport(null);
      setBanner({ type: "err", text: `Lỗi tải báo cáo ngày: ${err.message}` });
    }
  }, []);

  useEffect(() => {
    apiRequest("/api/health")
      .then((data) => setToday(data?.today || "2026-12-20"))
      .catch(() =>
        setBanner({ type: "err", text: "Chưa kết nối được Backend tại cổng 8080." })
      );
    loadStays("", "");
    loadDailyReport("2026-12-26");
  }, [loadStays, loadDailyReport]);

  async function handleCreateStay(e) {
    e.preventDefault();
    setBanner(null);
    try {
      const created = await apiRequest("/api/stays", {
        method: "POST",
        body: JSON.stringify({
          petName: form.petName,
          ownerName: form.ownerName,
          kennelType: form.kennelType,
          checkInDate: form.checkInDate,
          nights: Number(form.nights),
        }),
      });
      setBanner({
        type: "ok",
        text: `Đã tạo đơn #${created.id} (${created.petName} - ${created.kennelType}) tổng tiền ${formatVnd(created.totalPrice)}.`,
      });
      setForm(INITIAL_FORM);
      await loadStays(petNameFilter, statusFilter);
      await loadDailyReport(reportDate);
    } catch (err) {
      setBanner({ type: "err", text: `Không thể tạo đơn: ${err.message}` });
    }
  }

  async function handleFilter(e) {
    if (e) e.preventDefault();
    setBanner(null);
    await loadStays(petNameFilter, statusFilter);
  }

  async function handleResetFilter() {
    setPetNameFilter("");
    setStatusFilter("");
    setBanner(null);
    await loadStays("", "");
  }

  async function handleCancelStay(stay) {
    setBanner(null);
    try {
      const updated = await apiRequest(`/api/stays/${stay.id}/cancel`, {
        method: "POST",
      });
      setBanner({
        type: "ok",
        text: `Đã huỷ đơn #${updated.id} (${updated.petName}). Trạng thái: ${updated.status}.`,
      });
      await loadStays(petNameFilter, statusFilter);
      await loadDailyReport(reportDate);
    } catch (err) {
      setBanner({ type: "err", text: `Không thể huỷ đơn #${stay.id}: ${err.message}` });
    }
  }

  function openReschedule(stay) {
    setCompleteTarget(null);
    setRescheduleTarget(stay);
    setRescheduleDate(stay.checkInDate);
  }

  async function handleRescheduleSubmit(e) {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setBanner(null);
    try {
      const result = await apiRequest(`/api/stays/${rescheduleTarget.id}/reschedule`, {
        method: "POST",
        body: JSON.stringify({ newDate: rescheduleDate }),
      });
      setBanner({
        type: "ok",
        text: `Đã đổi lịch đơn #${result.stay.id} sang ${result.stay.checkInDate}. Phí đổi lần này: ${formatVnd(result.fee)} (tổng phí: ${formatVnd(result.stay.totalFee)}).`,
      });
      setHistoryPanel({ stay: result.stay, history: result.history });
      setRescheduleTarget(null);
      await loadStays(petNameFilter, statusFilter);
      await loadDailyReport(reportDate);
    } catch (err) {
      setBanner({
        type: "err",
        text: `Không thể đổi lịch đơn #${rescheduleTarget.id}: ${err.message}`,
      });
    }
  }

  async function handleViewHistory(stay) {
    setBanner(null);
    try {
      const data = await apiRequest(`/api/stays/${stay.id}/reschedules`);
      setHistoryPanel(data);
    } catch (err) {
      setBanner({ type: "err", text: `Lỗi tải lịch sử đơn #${stay.id}: ${err.message}` });
    }
  }

  function openComplete(stay) {
    setRescheduleTarget(null);
    setCompleteTarget(stay);
    setLoyaltyCode("");
  }

  async function handleCompleteSubmit(e) {
    e.preventDefault();
    if (!completeTarget) return;
    setBanner(null);
    try {
      const updated = await apiRequest(`/api/stays/${completeTarget.id}/complete`, {
        method: "POST",
        body: JSON.stringify({ loyaltyCode: loyaltyCode.trim() }),
      });
      setBanner({
        type: "ok",
        text: `Đã hoàn tất đơn #${updated.id} (${updated.petName}). Giảm giá: ${formatVnd(updated.discount)}, Thực thu: ${formatVnd(updated.finalAmount)}.`,
      });
      setCompleteTarget(null);
      setLoyaltyCode("");
      await loadStays(petNameFilter, statusFilter);
      await loadDailyReport(reportDate);
    } catch (err) {
      setBanner({
        type: "err",
        text: `Không thể hoàn tất đơn #${completeTarget.id}: ${err.message}`,
      });
    }
  }

  return (
    <div>
      <h1>PawCare - Quản lý lịch lưu trú thú cưng</h1>
      <div className="meta">Ngày hệ thống (TODAY): {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Tạo đơn lưu trú mới</h3>
        <form className="form-grid" onSubmit={handleCreateStay}>
          <input
            placeholder="Tên thú cưng"
            value={form.petName}
            onChange={(e) => setForm({ ...form, petName: e.target.value })}
            required
          />
          <input
            placeholder="Tên chủ nuôi"
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            required
          />
          <select
            value={form.kennelType}
            onChange={(e) => setForm({ ...form, kennelType: e.target.value })}
          >
            <option value="SMALL">Chuồng SMALL (200.000/đêm)</option>
            <option value="LARGE">Chuồng LARGE (250.000/đêm)</option>
          </select>
          <input
            type="date"
            value={form.checkInDate}
            onChange={(e) => setForm({ ...form, checkInDate: e.target.value })}
            required
          />
          <input
            type="number"
            min="1"
            max="30"
            value={form.nights}
            onChange={(e) => setForm({ ...form, nights: e.target.value })}
            required
          />
          <button type="submit">Đặt lịch</button>
        </form>
      </div>

      <div className="card">
        <h3>Danh sách đơn lưu trú</h3>
        <form className="filter-row" onSubmit={handleFilter}>
          <input
            placeholder="Tìm theo tên thú cưng..."
            value={petNameFilter}
            onChange={(e) => setPetNameFilter(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="BOOKED">BOOKED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
          <button type="submit">Lọc</button>
          <button type="button" className="secondary" onClick={handleResetFilter}>
            Đặt lại
          </button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Thú cưng</th>
                <th>Chủ nuôi</th>
                <th>Chuồng</th>
                <th>Ngày nhận</th>
                <th>Số đêm</th>
                <th>Tổng tiền</th>
                <th>Phí đổi</th>
                <th>Giảm giá / Thực thu</th>
                <th>Lần đổi</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loadingStays ? (
                <tr>
                  <td colSpan="12">Đang tải danh sách đơn...</td>
                </tr>
              ) : stays.length === 0 ? (
                <tr>
                  <td colSpan="12">Không có đơn lưu trú nào phù hợp.</td>
                </tr>
              ) : (
                stays.map((stay) => (
                  <tr key={stay.id}>
                    <td>#{stay.id}</td>
                    <td>{stay.petName}</td>
                    <td>{stay.ownerName}</td>
                    <td>{stay.kennelType}</td>
                    <td>{stay.checkInDate}</td>
                    <td>{stay.nights}</td>
                    <td>{formatVnd(stay.totalPrice)}</td>
                    <td>{formatVnd(stay.totalFee || 0)}</td>
                    <td>
                      {stay.status === "COMPLETED" ? (
                        <span>
                          -{formatVnd(stay.discount || 0)} /{" "}
                          <strong>
                            {formatVnd(
                              stay.finalAmount != null
                                ? stay.finalAmount
                                : stay.totalPrice + (stay.totalFee || 0) - (stay.discount || 0)
                            )}
                          </strong>
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td>{stay.rescheduleCount || 0}/2</td>
                    <td>
                      <span className={`badge badge-${stay.status.toLowerCase()}`}>
                        {stay.status}
                      </span>
                    </td>
                    <td className="actions-cell">
                      {stay.status === "BOOKED" && (
                        <>
                          <button
                            type="button"
                            className="secondary small"
                            onClick={() => openReschedule(stay)}
                          >
                            Đổi ngày
                          </button>
                          <button
                            type="button"
                            className="success small"
                            onClick={() => openComplete(stay)}
                          >
                            Hoàn tất
                          </button>
                          <button
                            type="button"
                            className="small"
                            onClick={() => handleCancelStay(stay)}
                          >
                            Huỷ
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="outline small"
                        onClick={() => handleViewHistory(stay)}
                      >
                        Lịch sử
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {rescheduleTarget && (
          <div className="subpanel">
            <h4>
              Đổi ngày nhận chuồng – Đơn #{rescheduleTarget.id} ({rescheduleTarget.petName}, ngày
              cũ: {rescheduleTarget.checkInDate})
            </h4>
            <form className="filter-row" onSubmit={handleRescheduleSubmit}>
              <input
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                required
              />
              <button type="submit">Xác nhận đổi lịch</button>
              <button
                type="button"
                className="secondary"
                onClick={() => setRescheduleTarget(null)}
              >
                Đóng
              </button>
            </form>
          </div>
        )}

        {completeTarget && (
          <div className="subpanel">
            <h4>
              Hoàn tất đơn & thanh toán – Đơn #{completeTarget.id} ({completeTarget.petName},{" "}
              {completeTarget.nights} đêm, giá gốc {formatVnd(completeTarget.totalPrice)}, phí đổi{" "}
              {formatVnd(completeTarget.totalFee || 0)})
            </h4>
            <form className="filter-row" onSubmit={handleCompleteSubmit}>
              <input
                placeholder="Mã ưu đãi (tuỳ chọn, VD: PAW10)"
                value={loyaltyCode}
                onChange={(e) => setLoyaltyCode(e.target.value)}
              />
              <button type="submit" className="success">
                Xác nhận hoàn tất
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setCompleteTarget(null)}
              >
                Đóng
              </button>
            </form>
          </div>
        )}

        {historyPanel && (
          <div className="subpanel">
            <div className="subpanel-header">
              <h4>
                Lịch sử đổi lịch – Đơn #{historyPanel.stay.id} ({historyPanel.stay.petName})
              </h4>
              <button
                type="button"
                className="secondary small"
                onClick={() => setHistoryPanel(null)}
              >
                Đóng
              </button>
            </div>
            {historyPanel.history.length === 0 ? (
              <p className="muted">Đơn này chưa có lần đổi lịch nào.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Lần</th>
                    <th>Ngày cũ</th>
                    <th>Ngày mới</th>
                    <th>Số ngày báo trước</th>
                    <th>Phí đổi</th>
                    <th>Ngày thực hiện</th>
                  </tr>
                </thead>
                <tbody>
                  {historyPanel.history.map((item, idx) => (
                    <tr key={item.id}>
                      <td>#{idx + 1}</td>
                      <td>{item.oldDate}</td>
                      <td>{item.newDate}</td>
                      <td>{item.daysBefore} ngày</td>
                      <td>{formatVnd(item.fee)}</td>
                      <td>{item.performedDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h3>Báo cáo công suất và doanh thu theo ngày</h3>
        <div className="filter-row">
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
          />
          <button type="button" onClick={() => loadDailyReport(reportDate)}>
            Xem báo cáo
          </button>
        </div>

        {dailyReport && (
          <div className="report-grid">
            <div className="report-box">
              <h4>Công suất chuồng BOOKED ({dailyReport.date})</h4>
              <ul>
                <li>
                  <strong>SMALL:</strong> Đã dùng {dailyReport.capacity.small.used}/
                  {dailyReport.capacity.small.max} (Còn trống:{" "}
                  {dailyReport.capacity.small.available})
                </li>
                <li>
                  <strong>LARGE:</strong> Đã dùng {dailyReport.capacity.large.used}/
                  {dailyReport.capacity.large.max} (Còn trống:{" "}
                  {dailyReport.capacity.large.available})
                </li>
              </ul>
            </div>
            <div className="report-box">
              <h4>Doanh thu đơn COMPLETED ({dailyReport.date})</h4>
              <ul>
                <li>
                  <strong>Số đơn hoàn tất:</strong> {dailyReport.revenue.completedCount}
                </li>
                <li>
                  <strong>Doanh thu gốc (totalPrice):</strong>{" "}
                  {formatVnd(dailyReport.revenue.baseRevenue)}
                </li>
                <li>
                  <strong>Tổng phí đổi lịch (totalFee):</strong>{" "}
                  {formatVnd(dailyReport.revenue.totalRescheduleFee)}
                </li>
                <li>
                  <strong>Tổng giảm giá (discount):</strong>{" "}
                  {formatVnd(dailyReport.revenue.totalDiscount)}
                </li>
                <li>
                  <strong>Doanh thu thực thu (finalAmount):</strong>{" "}
                  <strong>{formatVnd(dailyReport.revenue.netRevenue)}</strong>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
