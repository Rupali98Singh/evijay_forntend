
import { useState, useEffect } from "react";
import {
  Search, Plus, CarFront, CheckCircle,
  Clock, MapPin, Trash2, X, Wifi, WifiOff,
  ExternalLink, AlertTriangle
} from "lucide-react";

import API from "../../services/api";
import AuthenticatedImage from "../../Components/AuthenticatedImage";
import "../Admin/Css/Vehicles.css";

function Vehicles() {
  const [userRole] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null")?.role || "";
    } catch {
      return "";
    }
  });
  const canDeleteVehicles = ["admin", "super_admin"].includes(userRole);
  const [vehicles, setVehicles] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [vehiclePhotoFile, setVehiclePhotoFile] = useState(null);

  const initialForm = {
    vehicleNumber: "",
    vehicleType: "E-Rickshaw",
    partnerName: "",
    partnerPhone: "",
    city: "",
  };

  const [form, setForm] = useState(initialForm);

  const fetchVehicles = async () => {
    try {
      const res = await API.get("/vehicles");
      setVehicles(res.data.vehicles || []);
    } catch (error) {
      alert(error.response?.data?.message || "Vehicles load failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const saveVehicle = async (e) => {
    e.preventDefault();

    let vehicleSaved = false;
    try {
      let response;
      if (editingId) {
        response = await API.put(`/vehicles/${editingId}`, form);
      } else {
        response = await API.post("/vehicles", form);
      }
      vehicleSaved = true;

      if (vehiclePhotoFile) {
        const fileData = new FormData();
        fileData.append("file", vehiclePhotoFile);
        fileData.append("category", "vehicle_photo");
        fileData.append("vehicleId", editingId || response.data.vehicle._id);
        await API.post("/files/upload", fileData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      closeModal();
      await fetchVehicles();
      alert(editingId ? "Vehicle updated successfully" : "Vehicle added successfully");
    } catch (error) {
      const message = error.response?.data?.message || "Something went wrong";
      if (vehicleSaved) {
        closeModal();
        await fetchVehicles();
        alert(`Vehicle saved, but its photo could not be uploaded: ${message}`);
      } else {
        alert(message);
      }
    }
  };

  const editVehicle = (vehicle) => {
    setEditingId(vehicle._id);

    setForm({
      vehicleNumber: vehicle.vehicleNumber || "",
      vehicleType: vehicle.vehicleType || "E-Rickshaw",
      partnerName: vehicle.partnerName || "",
      partnerPhone: vehicle.partnerPhone || "",
      city: vehicle.city || "",
    });

    setShowModal(true);
    setVehiclePhotoFile(null);
  };

  const deleteVehicle = async (id) => {
    if (!window.confirm("Are you sure you want to delete this vehicle?")) {
      return;
    }

    try {
      await API.delete(`/vehicles/${id}`);
      alert("Vehicle deleted successfully");
      fetchVehicles();
    } catch (error) {
      alert(error.response?.data?.message || "Delete failed");
    }
  };

  const handleStatusChange = async (vehicle, newStatus) => {
    let statusReason = "";
    if (newStatus === "Suspended") {
      const enteredReason = window.prompt("Enter the suspension reason:");
      if (enteredReason === null) return;
      statusReason = enteredReason.trim();
      if (!statusReason) {
        alert("A suspension reason is required.");
        return;
      }
    }

    try {
      setUpdatingStatusId(vehicle._id);

      const res = await API.put(`/vehicles/${vehicle._id}`, {
        status: newStatus,
        statusReason,
      });

      if (res.data.vehicle) {
        setVehicles((prev) =>
          prev.map((item) =>
            item._id === vehicle._id ? res.data.vehicle : item
          )
        );
      } else {
        await fetchVehicles();
      }

      alert(`Vehicle status changed to ${newStatus}`);
    } catch (error) {
      alert(error.response?.data?.message || "Status update failed");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
    setVehiclePhotoFile(null);
  };

  // GPS status comes from backend
  const getGpsStatus = (vehicle) => {
    return vehicle.gpsStatus || "Unavailable";
  };

  const getLastUpdate = (vehicle) => {
    if (!vehicle.lastLocationUpdate) {
      return "Never updated";
    }

    return new Date(vehicle.lastLocationUpdate).toLocaleString();
  };

  const filteredVehicles = vehicles.filter((vehicle) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      vehicle.vehicleNumber?.toLowerCase().includes(searchText) ||
      vehicle.partnerName?.toLowerCase().includes(searchText) ||
      vehicle.city?.toLowerCase().includes(searchText);

    const matchesFilter =
      filter === "All" || vehicle.status === filter;

    return matchesSearch && matchesFilter;
  });

  const activeCount = vehicles.filter(
    (v) => v.status === "Active"
  ).length;

  const inactiveCount = vehicles.filter(
    (v) => v.status === "Inactive"
  ).length;

  const gpsOnline = vehicles.filter(
    (v) => getGpsStatus(v) === "Online"
  ).length;

  const gpsStale = vehicles.filter(
    (v) => getGpsStatus(v) === "Stale"
  ).length;

  const gpsUnavailable = vehicles.filter(
    (v) => getGpsStatus(v) === "Unavailable"
  ).length;

  return (
    <div className="vehicles-page">

      <div className="vehicles-heading">
        <div>
          <span className="vehicles-label">
            NETWORK MANAGEMENT
          </span>

          <h1>Vehicles Management</h1>
          <p>Manage registered vehicles and GPS locations.</p>
        </div>

        <button
          className="add-vehicle-btn"
          onClick={() => setShowModal(true)}
        >
          <Plus size={19} />
          Add New Vehicle
        </button>
      </div>

      <div className="vehicle-stats">

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon blue">
            <CarFront />
          </div>
          <div>
            <p>Total Vehicles</p>
            <h2>{vehicles.length}</h2>
          </div>
        </div>

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon green">
            <CheckCircle />
          </div>
          <div>
            <p>Active Vehicles</p>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon orange">
            <Clock />
          </div>
          <div>
            <p>Inactive Vehicles</p>
            <h2>{inactiveCount}</h2>
          </div>
        </div>

      </div>

      <div className="vehicle-stats">

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon green">
            <Wifi />
          </div>
          <div>
            <p>GPS Online</p>
            <h2>{gpsOnline}</h2>
          </div>
        </div>

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon orange">
            <AlertTriangle />
          </div>
          <div>
            <p>GPS Stale</p>
            <h2>{gpsStale}</h2>
          </div>
        </div>

        <div className="vehicle-stat-card">
          <div className="vehicle-stat-icon blue">
            <WifiOff />
          </div>
          <div>
            <p>GPS Unavailable</p>
            <h2>{gpsUnavailable}</h2>
          </div>
        </div>

      </div>

      <div className="vehicles-table-card">

        <div className="vehicles-table-header">
          <div>
            <h3>All Vehicles</h3>
            <p>Vehicle details and GPS tracking information.</p>
          </div>

          <div className="vehicles-controls">

            <div className="vehicle-search">
              <Search size={18} />

              <input
                placeholder="Search vehicles..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Suspended">Suspended</option>
            </select>

          </div>
        </div>

        <div className="vehicles-table-wrapper">

          <table className="vehicles-table">

            <thead>
              <tr>
                <th>VEHICLE NUMBER</th>
                <th>PARTNER NAME</th>
                <th>PHONE</th>
                <th>CITY</th>
                <th>GPS STATUS</th>
                <th>LAST UPDATE</th>
                <th>GPS LOCATION</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="9" className="no-vehicles">
                    Loading vehicles...
                  </td>
                </tr>
              ) : (
                filteredVehicles.map((vehicle) => {
                  const gpsStatus = getGpsStatus(vehicle);

                  const hasLocation =
                    vehicle.latitude !== null &&
                    vehicle.latitude !== undefined &&
                    vehicle.longitude !== null &&
                    vehicle.longitude !== undefined;

                  const mapUrl = hasLocation
                    ? `https://www.google.com/maps?q=${vehicle.latitude},${vehicle.longitude}`
                    : null;

                  return (
                    <tr key={vehicle._id}>

                      <td className="vehicle-number">
                        {vehicle.vehiclePhoto ? (
                          <AuthenticatedImage
                            src={vehicle.vehiclePhoto}
                            alt={`${vehicle.vehicleNumber} vehicle`}
                            className="vehicle-photo-thumbnail"
                          />
                        ) : (
                          <CarFront size={19} />
                        )}
                        {vehicle.vehicleNumber}
                        <small>{vehicle.vehicleId}</small>
                      </td>

                      <td>{vehicle.partnerName}</td>
                      <td>{vehicle.partnerPhone}</td>

                      <td>
                        <MapPin size={15} />
                        {vehicle.city}
                      </td>

                      <td>
                        {gpsStatus === "Online" && (
                          <span>
                            <Wifi size={15} />
                            Online
                          </span>
                        )}

                        {gpsStatus === "Stale" && (
                          <span>
                            <AlertTriangle size={15} />
                            Stale
                          </span>
                        )}

                        {gpsStatus === "Unavailable" && (
                          <span>
                            <WifiOff size={15} />
                            Unavailable
                          </span>
                        )}
                      </td>

                      <td>{getLastUpdate(vehicle)}</td>

                      <td>
                        {mapUrl ? (
                          <a
                            href={mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="vehicle-map-link"
                          >
                            <MapPin size={15} />
                            View Map
                            <ExternalLink size={13} />
                          </a>
                        ) : (
                          <span>No Location</span>
                        )}
                      </td>

                      <td>
                        <select
                          className={`vehicle-status status-control ${vehicle.status?.toLowerCase()}`}
                          value={vehicle.status || "Active"}
                          disabled={updatingStatusId === vehicle._id}
                          title={vehicle.statusReason || ""}
                          onChange={(e) =>
                            handleStatusChange(vehicle, e.target.value)
                          }
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                          <option value="Suspended">Suspended</option>
                        </select>
                      </td>

                      <td className="vehicle-row-actions">
                        <button
                          type="button"
                          className="edit-vehicle-btn"
                          onClick={() => editVehicle(vehicle)}
                        >
                          Edit
                        </button>

                        {canDeleteVehicles && (
                          <button
                            type="button"
                            className="delete-vehicle-btn"
                            onClick={() => deleteVehicle(vehicle._id)}
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                      </td>

                    </tr>
                  );
                })
              )}

              {!loading && filteredVehicles.length === 0 && (
                <tr>
                  <td colSpan="9" className="no-vehicles">
                    No vehicles found
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      </div>

      {showModal && (

        <div className="vehicle-modal-overlay">

          <div className="vehicle-modal">

            <div className="vehicle-modal-heading">

              <div>
                <h2>
                  {editingId ? "Edit Vehicle" : "Add New Vehicle"}
                </h2>

                <p>Enter vehicle details below.</p>
              </div>

              <button type="button" onClick={closeModal}>
                <X />
              </button>

            </div>

            <form onSubmit={saveVehicle}>

              <label>Vehicle Number</label>

              <input
                placeholder="e.g. UP78 AB 1234"
                value={form.vehicleNumber}
                onChange={(e) =>
                  setForm({
                    ...form,
                    vehicleNumber: e.target.value,
                  })
                }
                required
              />

              <label>Vehicle Type</label>

              <select
                value={form.vehicleType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    vehicleType: e.target.value,
                  })
                }
              >
                <option value="E-Rickshaw">E-Rickshaw</option>
                <option value="Auto Rickshaw">Auto Rickshaw</option>
              </select>

              <label>Partner Name</label>

              <input
                placeholder="Enter partner name"
                value={form.partnerName}
                onChange={(e) =>
                  setForm({
                    ...form,
                    partnerName: e.target.value,
                  })
                }
                required
              />

              <label>Partner Phone</label>

              <input
                type="tel"
                placeholder="Enter partner phone"
                value={form.partnerPhone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    partnerPhone: e.target.value,
                  })
                }
                required
              />

              <label>City</label>

              <input
                placeholder="Enter city"
                value={form.city}
                onChange={(e) =>
                  setForm({
                    ...form,
                    city: e.target.value,
                  })
                }
                required
              />

              <label>Vehicle Photo (Optional)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setVehiclePhotoFile(event.target.files?.[0] || null)}
              />

              <button
                type="submit"
                className="save-vehicle-btn"
              >
                {editingId ? "Update Vehicle" : "Add Vehicle"}
              </button>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default Vehicles;
