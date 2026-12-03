import { useEffect, useState } from 'react';
import { api } from '../api';

export default function AgeCategoryBadge({ months }) {
  const [categories, setCategories] = useState([]);
  useEffect(() => { api.ageCategories.list().then(({ categories }) => setCategories(categories)); }, []);

  if (months == null) return null;
  const cat = categories.find(c => months >= c.min_months && months <= c.max_months);
  if (!cat) return <span className="badge">Sin categoría</span>;

  return (
    <span className="badge badge-activo">
      {cat.name} {cat.requires_crib && '· cunero'}
      {cat.diaper_required && ' · pañal'}
    </span>
  );
}