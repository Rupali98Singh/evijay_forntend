import { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import RouteMap from "../../Components/RouteMap";
import "./MyVehicles.css";

const dateInputValue = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

function MyVehicles() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [areaFilter, setAreaFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [routeFrom, setRouteFrom] = useState("");
  const [routeTo, setRouteTo] = useState("");

  useEffect(() => {
    API.get("/clients/vehicles")
      .then((response) => setRows(response.data.vehicles || []))
      .catch((requestError) =>
        setError(
          requestError.response?.data?.message || "Unable to load vehicles"
        )
      );
  }, []);

  const campaigns = useMemo(
    () => [...new Set(rows.map((row) => row.assignment?.campaignName).filter(Boolean))],
    [rows]
  );
  const cities = useMemo(
    () => [...new Set(rows.map((row) => row.vehicle?.city).filter(Boolean))],
    [rows]
  );
  const areas = useMemo(
    () => [...new Set(rows.map((row) => row.vehicle?.operatingZone).filter(Boolean))],
    [rows]
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter(({ assignment = {}, vehicle = {} }) => {
      const searchable = [
        vehicle.vehicleId,
        vehicle.vehicleNumber,
        vehicle.city,
        vehicle.operatingZone,
        assignment.campaignName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const start = dateInputValue(assignment.startDate);
      const end = dateInputValue(assignment.endDate);

      return (
        (!query || searchable.includes(query)) &&
        (campaignFilter === "All" ||
          assignment.campaignName === campaignFilter) &&
        (cityFilter === "All" || vehicle.city === cityFilter) &&
        (areaFilter === "All" || vehicle.operatingZone === areaFilter) &&
        (statusFilter === "All" || assignment.status === statusFilter) &&
        (!filterDateFrom || end >= filterDateFrom) &&
        (!filterDateTo || start <= filterDateTo)
      );
    });
  }, [
    rows,
    search,
    campaignFilter,
    cityFilter,
    areaFilter,
    statusFilter,
    filterDateFrom,
    filterDateTo,
  ]);

  const openDetail = async (row) => {
    const start = new Date(row.assignment.startDate);
    const end = new Date(row.assignment.endDate);
    const today = new Date();
    const rangeEnd = new Date(Math.min(end.getTime(), today.getTime()));
    const rangeStart = new Date(
      Math.max(
        start.getTime(),
        Math.max(start.getTime(), rangeEnd.getTime()) -
          6 * 24 * 60 * 60 * 1000
      )
    );
    const from = dateInputValue(rangeStart);
    const to = dateInputValue(Math.max(start.getTime(), rangeEnd.getTime()));

    setRouteFrom(from);
    setRouteTo(to);
    await loadDetail(row.assignment._id, from, to);
  };

  const loadDetail = async (assignmentId, from = routeFrom, to = routeTo) => {
    setDetailLoading(true);
    setError("");
    try {
      const response = await API.get(`/clients/vehicles/${assignmentId}`, {
        params: { from, to },
      });
      setDetail(response.data);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to load vehicle detail"
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const routePoints = useMemo(
    () => (detail?.routeHistory || []).slice(-30),
    [detail?.routeHistory]
  );
  const trackingGaps = useMemo(() => {
    const points = detail?.routeHistory || [];
    const gapThresholdMs =
      Number(detail?.gpsStaleAfterMinutes || 15) * 60 * 1000;
    return points.slice(1).filter((point, index) => {
      const previousTime = new Date(points[index].recordedAt).getTime();
      const currentTime = new Date(point.recordedAt).getTime();
      return currentTime - previousTime > gapThresholdMs;
    }).length;
  }, [detail?.gpsStaleAfterMinutes, detail?.routeHistory]);

  return (
    <div className="portal-page client-vehicles-page">
      <h1>Assigned Vehicles</h1>
      <p>Vehicles assigned to your campaigns, with permitted GPS details.</p>
      {error && <p className="client-vehicles-error" role="alert">{error}</p>}

      <section className="client-vehicle-filters" aria-label="Filter vehicles">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search vehicle, campaign, city or area"
          aria-label="Search assigned vehicles"
        />
        <select
          value={campaignFilter}
          onChange={(event) => setCampaignFilter(event.target.value)}
          aria-label="Filter by campaign"
        >
          <option value="All">All campaigns</option>
          {campaigns.map((campaign) => (
            <option key={campaign} value={campaign}>{campaign}</option>
          ))}
        </select>
        <select
          value={cityFilter}
          onChange={(event) => setCityFilter(event.target.value)}
          aria-label="Filter by city"
        >
          <option value="All">All cities</option>
          {cities.map((city) => <option key={city} value={city}>{city}</option>)}
        </select>
        <select
          value={areaFilter}
          onChange={(event) => setAreaFilter(event.target.value)}
          aria-label="Filter by operating area"
        >
          <option value="All">All areas</option>
          {areas.map((area) => <option key={area} value={area}>{area}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by ad status"
        >
          <option value="All">All statuses</option>
          {["Active", "Paused", "Stopped", "Completed", "Pending"].map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <input
          type="date"
          value={filterDateFrom}
          onChange={(event) => setFilterDateFrom(event.target.value)}
          aria-label="Assignments starting on or after"
        />
        <input
          type="date"
          value={filterDateTo}
          onChange={(event) => setFilterDateTo(event.target.value)}
          aria-label="Assignments ending on or before"
        />
      </section>

      <div className="client-vehicle-table-wrap">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Vehicle ID</th>
              <th>Campaign</th>
              <th>City / Area</th>
              <th>Ad Status</th>
              <th>Cover Verified</th>
              <th>GPS Status</th>
              <th>Ad Dates</th>
              <th>Active Days</th>
              <th>Last GPS Update</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row) => {
              const { assignment, vehicle } = row;
              return (
                <tr key={assignment._id}>
                  <td>{vehicle?.vehicleId || vehicle?.vehicleNumber || "N/A"}</td>
                  <td>{assignment.campaignName}</td>
                  <td>
                    {[vehicle?.city, vehicle?.operatingZone]
                      .filter(Boolean)
                      .join(" / ") || "—"}
                  </td>
                  <td>
                    <span className={`status-badge ${assignment.status?.toLowerCase()}`}>
                      {assignment.status}
                    </span>
                  </td>
                  <td>
                    <span className="status-badge">
                      {assignment.verificationStatus || "Not Submitted"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`status-badge gps-${String(
                        vehicle?.gpsStatus || "Unavailable"
                      ).toLowerCase()}`}
                    >
                      {vehicle?.gpsStatus || "Unavailable"}
                    </span>
                  </td>
                  <td>
                    {dateInputValue(assignment.startDate)} –{" "}
                    {dateInputValue(assignment.endDate)}
                  </td>
                  <td>{assignment.activeDays ?? 0}</td>
                  <td>
                    {vehicle?.lastLocationUpdate
                      ? new Date(vehicle.lastLocationUpdate).toLocaleString()
                      : "—"}
                  </td>
                  <td>
                    <button type="button" onClick={() => openDetail(row)}>
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan="10" className="client-vehicles-empty">
                  {rows.length
                    ? "No vehicles match these filters."
                    : "No vehicles are assigned to your campaigns yet. Ask your admin to create a campaign and assign active vehicles."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {detailLoading && <p>Loading vehicle detail...</p>}
      {detail && (
        <section className="client-vehicle-detail portal-card">
          <div className="client-vehicle-detail-heading">
            <div>
              <h2>{detail.vehicle?.vehicleId || detail.vehicle?.vehicleNumber || "Assigned vehicle"}</h2>
              <p>
                {detail.assignment?.campaignName} · {detail.assignment?.status}
              </p>
            </div>
            <button type="button" onClick={() => setDetail(null)}>Close</button>
          </div>
          <div className="client-route-filters">
            <label>
              From
              <input
                type="date"
                value={routeFrom}
                onChange={(event) => setRouteFrom(event.target.value)}
              />
            </label>
            <label>
              To
              <input
                type="date"
                value={routeTo}
                onChange={(event) => setRouteTo(event.target.value)}
              />
            </label>
            <button
              type="button"
              onClick={() => loadDetail(detail.assignment._id)}
              disabled={detailLoading || !routeFrom || !routeTo || routeFrom > routeTo}
            >
              Apply date range
            </button>
          </div>
          <div className="client-route-summary">
            <span>Permitted GPS points: {detail.routeHistory?.length || 0}</span>
            <span>Distance driven: {detail.routeMetrics?.distanceKm ?? 0} km</span>
            <span>Est. impressions: {(detail.routeMetrics?.estimatedImpressions ?? 0).toLocaleString("en-IN")}</span>
            <span>
              GPS gaps over {detail.gpsStaleAfterMinutes || 15} minutes: {trackingGaps}
            </span>
            <span>
              Last permitted update:{" "}
              {detail.lastPermittedLocation?.recordedAt
                ? new Date(detail.lastPermittedLocation.recordedAt).toLocaleString()
                : "No location in this date range"}
            </span>
          </div>
          {detail.routeHistoryHasMore && (
            <p className="client-vehicles-route-limit" role="status">
              This date range has more than 5,000 GPS points. Narrow the date range to view a complete route.
            </p>
          )}
          <RouteMap routePoints={routePoints} />
          <h3>Status Timeline</h3>
          {(detail.statusHistory || []).map((item, index) => (
            <p key={`${item.changedAt}-${index}`}>
              {item.status} · {new Date(item.changedAt).toLocaleString()}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}

export default MyVehicles;
