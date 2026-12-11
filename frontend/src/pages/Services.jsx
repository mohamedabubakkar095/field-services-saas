import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function Services() {
  const [services, setServices] = useState([]);
  const [bookingInputs, setBookingInputs] = useState({});
  const role = localStorage.getItem('user_role');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await api.get('/services/');
        setServices(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchServices();
  }, []);

  const handleRequestService = async (serviceId) => {
    const input = bookingInputs[serviceId];
    if (!input?.scheduled_date || !input?.start_time || !input?.address) {
      alert('Please fill Date, Start Time, and Service Address.');
      return;
    }
    try {
      await api.post('/dispatch/tickets/', {
        service: serviceId,
        scheduled_date: input.scheduled_date,
        start_time: input.start_time,
        address: input.address,
      });
      alert('Service ticket raised! Operations team will assign a technician shortly.');
      navigate('/tickets');
    } catch (err) {
      alert(JSON.stringify(err.response?.data || 'Failed to raise ticket'));
    }
  };

  return (
    <div style={{ maxWidth: '900px', margin: '24px auto', padding: '0 16px' }}>
      <h2>Available Field Services</h2>
      {services.length === 0 ? (
        <p>No services published yet. Login as Operations Manager to add services.</p>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {services.map((srv) => (
            <div key={srv.id} style={{ border: '1px solid #ddd', padding: '16px', borderRadius: '8px' }}>
              <small style={{ background: '#eef', padding: '3px 8px', borderRadius: '4px' }}>
                {srv.category}
              </small>
              <h3 style={{ margin: '8px 0 4px' }}>{srv.name} — ₹{srv.base_price}</h3>
              <p style={{ fontSize: '14px', color: '#555' }}>{srv.description}</p>
              <small>Estimated Duration: {srv.estimated_duration_mins} mins</small>

              {role === 'CUSTOMER' && (
                <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="date"
                    onChange={(e) =>
                      setBookingInputs({
                        ...bookingInputs,
                        [srv.id]: { ...bookingInputs[srv.id], scheduled_date: e.target.value },
                      })
                    }
                  />
                  <input
                    type="time"
                    onChange={(e) =>
                      setBookingInputs({
                        ...bookingInputs,
                        [srv.id]: { ...bookingInputs[srv.id], start_time: e.target.value },
                      })
                    }
                  />
                  <input
                    type="text"
                    placeholder="Service Address"
                    style={{ flex: '1', minWidth: '200px' }}
                    onChange={(e) =>
                      setBookingInputs({
                        ...bookingInputs,
                        [srv.id]: { ...bookingInputs[srv.id], address: e.target.value },
                      })
                    }
                  />
                  <button onClick={() => handleRequestService(srv.id)}>Request Service</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}