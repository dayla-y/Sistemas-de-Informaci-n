import { useAuth } from '../AuthContext';

export default function Profile() {
  const { user } = useAuth();
  return (
    <div className="card">
      <h2>Mi perfil</h2>
      <p><strong>ID:</strong> {user.id}</p>
      <p><strong>Nombre:</strong> {user.name}</p>
      <p><strong>Email:</strong> {user.email}</p>
    </div>
  );
}