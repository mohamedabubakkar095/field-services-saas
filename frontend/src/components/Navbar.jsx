import { Link, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const navigate = useNavigate();
  const token = localStorage.getItem('access_token');
  const username = localStorage.getItem('username');
  const role = localStorage.getItem('user_role');

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
    window.location.reload();
  };

  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid #ddd' }}>
      <div style={{ display: 'flex', gap: '16px' }}>
        <Link to="/">Services</Link>
        {role === 'MANAGER' && <Link to="/manager">Operations Dashboard</Link>}
        {(role === 'CUSTOMER' || role === 'TECHNICIAN') && <Link to="/tickets">My Tickets</Link>}
      </div>
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        {token ? (
          <>
            <span>Hi, <strong>{username}</strong> ({role})</span>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}