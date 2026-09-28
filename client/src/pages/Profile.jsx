import { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function Profile() {
  const { user, updateProfile, changePassword } = useAuth();

  const [name, setName] = useState(user.name);
  const [nameMsg, setNameMsg] = useState({ type: '', text: '' });

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });

  const handleNameSubmit = async (e) => {
    e.preventDefault();
    setNameMsg({ type: '', text: '' });
    try {
      await updateProfile(name);
      setNameMsg({ type: 'ok', text: 'Nombre actualizado' });
    } catch (err) {
      setNameMsg({ type: 'error', text: err.message });
    }
  };

  const handlePwdSubmit = async (e) => {
    e.preventDefault();
    setPwdMsg({ type: '', text: '' });

    if (pwd.newPassword !== pwd.confirm) {
      return setPwdMsg({ type: 'error', text: 'Las contraseñas no coinciden' });
    }
    try {
      await changePassword(pwd.currentPassword, pwd.newPassword);
      setPwdMsg({ type: 'ok', text: 'Contraseña actualizada' });
      setPwd({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwdMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="card">
      <h2>Mi perfil</h2>
      <p><strong>ID:</strong> {user.id}</p>
      <p><strong>Email:</strong> {user.email}</p>

      {/* Formulario nombre */}
      <form onSubmit={handleNameSubmit} className="subform">
        <label>Nombre</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        {nameMsg.text && <p className={nameMsg.type}>{nameMsg.text}</p>}
        <button type="submit">Guardar nombre</button>
      </form>

      {/* Formulario contraseña */}
      <form onSubmit={handlePwdSubmit} className="subform">
        <label>Cambiar contraseña</label>
        <input
          type="password"
          placeholder="Contraseña actual"
          value={pwd.currentPassword}
          onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
          required
        />
        <input
          type="password"
          placeholder="Nueva contraseña (mín. 6)"
          value={pwd.newPassword}
          onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
          required
          minLength={6}
        />
        <input
          type="password"
          placeholder="Confirmar nueva contraseña"
          value={pwd.confirm}
          onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })}
          required
          minLength={6}
        />
        {pwdMsg.text && <p className={pwdMsg.type}>{pwdMsg.text}</p>}
        <button type="submit">Cambiar contraseña</button>
      </form>
    </div>
  );
}