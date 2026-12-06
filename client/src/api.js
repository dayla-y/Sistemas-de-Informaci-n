const API = '/api/users';

async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Error en la petición');
  return data;
}

export const api = {
  register: (body) => request(`${API}/register`, { method: 'POST', body: JSON.stringify(body) }),
  login:    (body) => request(`${API}/login`,    { method: 'POST', body: JSON.stringify(body) }),
  logout:   ()     => request(`${API}/logout`,   { method: 'POST' }),
  me:       ()     => request(`${API}/me`),
  updateProfile:  (body) => request(`${API}/me`,          { method: 'PUT', body: JSON.stringify(body) }),
  changePassword: (body) => request(`${API}/me/password`, { method: 'PUT', body: JSON.stringify(body) }),
  children: {
    list:   ()        => request('/api/children'),
    get:    (id)      => request(`/api/children/${id}`),
    create: (body)    => request('/api/children', { method: 'POST', body: JSON.stringify(body) }),
    update: (id,body) => request(`/api/children/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id,body) => request(`/api/children/${id}`, { method: 'DELETE', body: JSON.stringify(body) }),
    classroom: (childId) => request(`/api/children/${childId}/classroom`),
    status: (childId) => request(`/api/children/${childId}/status`),
    quickList: () => request('/api/children/quick-list'),
  },
  preinscriptions: {
    create:  (body)   => request('/api/preinscriptions', { method: 'POST', body: JSON.stringify(body) }),
    list:    (status) => request(`/api/preinscriptions${status ? `?status=${status}` : ''}`),
    approve: (id)     => request(`/api/preinscriptions/${id}/approve`, { method: 'PUT' }),
    reject:  (id,reason) => request(`/api/preinscriptions/${id}/reject`, { method: 'PUT', body: JSON.stringify({ reason }) }),
    completeBirth: (id, body) =>
    request(`/api/preinscriptions/${id}/complete-birth`, {
      method: 'PUT',
      body: JSON.stringify(body)
    }),
  },
  users: {
    list:      ()       => request('/api/users'),
    updateRole:(id,r)   => request(`/api/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role: r }) }),
  },
  
  authorized: {
    list:   (childId)        => request(`/api/children/${childId}/authorized`),
    add:    (childId, body)  => request(`/api/children/${childId}/authorized`, { method: 'POST', body: JSON.stringify(body) }),
    remove: (childId, id)    => request(`/api/children/${childId}/authorized/${id}`, { method: 'DELETE' }),
  },
  medical: {
    get:          (childId)       => request(`/api/children/${childId}/medical`),
    upsert:       (childId, body) => request(`/api/children/${childId}/medical`, { method: 'PUT', body: JSON.stringify(body) }),
    addMedication:(childId, body) => request(`/api/children/${childId}/medical/medications`, { method: 'POST', body: JSON.stringify(body) }),
    removeMedication:(childId, medId) => request(`/api/children/${childId}/medical/medications/${medId}`, { method: 'DELETE' }),
  },
  payments: {
    list:  (childId)         => request(`/api/children/${childId}/payments`),
    pay:   (childId, id, b)  => request(`/api/children/${childId}/payments/${id}/pay`,   { method: 'PUT', body: JSON.stringify(b || {}) }),
    unpay: (childId, id)     => request(`/api/children/${childId}/payments/${id}/unpay`, { method: 'PUT' }),
  },
  checkins: {
    list:     (childId)         => request(`/api/children/${childId}/checkins`),
    create:   (childId, body)   => request(`/api/children/${childId}/checkins`, { method: 'POST', body: JSON.stringify(body) }),
    checkout: (childId, _id, body) =>
      request(`/api/children/${childId}/checkouts/authorize`, {
        method: 'POST', body: JSON.stringify(body),
      }),    
  },
  supplies: {
    types:        ()                 => request('/api/supplies'),
    getForChild:  (childId)          => request(`/api/children/${childId}/supplies`),
    setForChild:  (childId, supplies)=> request(`/api/children/${childId}/supplies`, { method: 'PUT', body: JSON.stringify({ supplies }) }),
  },
  ageCategories: {
    list: () => request('/api/age-categories'),
  },

  cycles: {
    list:   ()     => request('/api/cycles'),
    create: (body) => request('/api/cycles', { method: 'POST', body: JSON.stringify(body) }),
  },
  classrooms: {
    list:   ({ cycleId, categoryId } = {}) => {
      const q = new URLSearchParams();
      if (cycleId) q.set('cycleId', cycleId);
      if (categoryId) q.set('categoryId', categoryId);
      return request(`/api/classrooms${q.toString() ? `?${q}` : ''}`);
    },
    create: (body)      => request('/api/classrooms', { method: 'POST', body: JSON.stringify(body) }),
    update: (id, body)  => request(`/api/classrooms/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    students: (id)      => request(`/api/classrooms/${id}/students`),
    assignTeacher:   (id, userId) => request(`/api/classrooms/${id}/teachers`, { method: 'POST', body: JSON.stringify({ user_id: userId }) }),
    unassignTeacher: (id, userId) => request(`/api/classrooms/${id}/teachers/${userId}`, { method: 'DELETE' }),
    teacherAssignments: () => request('/api/classrooms/teachers/assignments'),
    assignStudent:   (id, childId, notes) => request(`/api/classrooms/${id}/students`, { method: 'POST', body: JSON.stringify({ child_id: childId, notes }) }),
    unassignStudent: (id, childId) => request(`/api/classrooms/${id}/students/${childId}`, { method: 'DELETE' }),
    childrenAssignment: () => request('/api/classrooms/children/assignment'),
    teachers: {
      listForClassroom: (id)            => request(`/api/classrooms/${id}/teachers`),
      listAll:          ()              => request('/api/classrooms/teachers/assignments'),
      assign:           (id, userId, role) =>
        request(`/api/classrooms/${id}/teachers`, {
          method: 'POST',
          body: JSON.stringify({ user_id: userId, role }),
        }),
      changeRole:       (id, userId, role) =>
        request(`/api/classrooms/${id}/teachers/${userId}/role`, {
          method: 'PUT',
          body: JSON.stringify({ role }),
        }),
      unassign:         (id, userId)    =>
        request(`/api/classrooms/${id}/teachers/${userId}`, { method: 'DELETE' }),
    },
    mine: () => request('/api/classrooms/mine'),
  },
  classroomChangeRequests: {
    create:  (body)        => request('/api/classroom-change-requests', { method: 'POST', body: JSON.stringify(body) }),
    list:    ({ status, childId } = {}) => {
      const q = new URLSearchParams();
      if (status)  q.set('status', status);
      if (childId) q.set('childId', childId);
      return request(`/api/classroom-change-requests${q.toString() ? `?${q}` : ''}`);
    },
    approve: (id)          => request(`/api/classroom-change-requests/${id}/approve`, { method: 'PUT' }),
    reject:  (id, reason)  => request(`/api/classroom-change-requests/${id}/reject`, { method: 'PUT', body: JSON.stringify({ reason }) }),
  },
  daily: {
    summary: (childId, date) =>
      request(`/api/children/${childId}/daily-summary${date ? `?date=${encodeURIComponent(date)}` : ''}`),
    log: (childId, date) =>
      request(`/api/children/${childId}/daily-log${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  },
    attendance: {
    // Por niño
    listForChild: (childId, { from, to } = {}) => {
      const q = new URLSearchParams();
      if (from) q.set('from', from);
      if (to)   q.set('to', to);
      return request(`/api/children/${childId}/attendance${q.toString() ? `?${q}` : ''}`);
    },
    upsert: (childId, body) =>
      request(`/api/children/${childId}/attendance`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    // Por salón (pase de lista)
    listForClassroom: (classroomId, date) =>
      request(`/api/classrooms/${classroomId}/attendance?date=${encodeURIComponent(date)}`),
    // Reporte a autoridad (admin)
    reportToAuthority: (attendanceId) =>
      request(`/api/attendance/${attendanceId}/report-authority`, { method: 'PUT' }),
    // Faltas sin aviso pendientes de reportar
    unnotified: ({ cycleId, date }) => {
      const q = new URLSearchParams({ cycleId, date });
      return request(`/api/attendance/unnotified?${q}`);
    },
  },

  justifications: {
    listForChild: (childId, status) => {
      const q = status ? `?status=${status}` : '';
      return request(`/api/children/${childId}/justifications${q}`);
    },
    remaining: (childId) =>
      request(`/api/children/${childId}/justifications/remaining`),
    create: (childId, body) =>
      request(`/api/children/${childId}/justifications`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    list: ({ status, cycleId } = {}) => {
      const q = new URLSearchParams();
      if (status)  q.set('status', status);
      if (cycleId) q.set('cycleId', cycleId);
      return request(`/api/justifications${q.toString() ? `?${q}` : ''}`);
    },
    approve: (id)       => request(`/api/justifications/${id}/approve`, { method: 'PUT' }),
    reject:  (id, body) => request(`/api/justifications/${id}/reject`,  { method: 'PUT', body: JSON.stringify(body) }),
  },

  activities: {
    types: () => request('/api/activities/types'),
    list: ({ classroomId, date, status } = {}) => {
      const q = new URLSearchParams();
      if (classroomId) q.set('classroomId', classroomId);
      if (date)        q.set('date', date);
      if (status)      q.set('status', status);
      return request(`/api/activities${q.toString() ? `?${q}` : ''}`);
    },
    listForClassroom: (classroomId, { date, status } = {}) => {
      const q = new URLSearchParams();
      if (date)   q.set('date', date);
      if (status) q.set('status', status);
      return request(`/api/classrooms/${classroomId}/activities${q.toString() ? `?${q}` : ''}`);
    },
    createForClassroom: (classroomId, body) =>
      request(`/api/classrooms/${classroomId}/activities`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    get: (id) => request(`/api/activities/${id}`),
    updateStatus: (id, status) =>
      request(`/api/activities/${id}/status`, {
        method: 'PUT', body: JSON.stringify({ status }),
      }),
    participation: (id) => request(`/api/activities/${id}/participation`),
    registerParticipation: (id, body) =>
      request(`/api/activities/${id}/participation`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    listForChild: (childId) => request(`/api/children/${childId}/activities`),
  },
    feeding: {
    schedules: ({ ageCategoryId } = {}) => {
      const q = ageCategoryId ? `?ageCategoryId=${ageCategoryId}` : '';
      return request(`/api/feeding/schedules${q}`);
    },
    classroomSchedules: (classroomId) => request(`/api/classrooms/${classroomId}/feeding/schedules`),
    childSchedules: (childId) => request(`/api/children/${childId}/feeding/schedules`),
    listChildRecords: (childId, { from, to } = {}) => {
      const q = new URLSearchParams();
      if (from) q.set('from', from);
      if (to)   q.set('to', to);
      return request(`/api/children/${childId}/feeding/records${q.toString() ? `?${q}` : ''}`);
    },
    registerMeal: (childId, body) =>
      request(`/api/children/${childId}/feeding/records`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    listClassroomMeals: (classroomId, date) =>
      request(`/api/classrooms/${classroomId}/feeding?date=${encodeURIComponent(date)}`),

    restrictions: {
      list:        (childId)            => request(`/api/children/${childId}/feeding/restrictions`),
      create:      (childId, body)      => request(`/api/children/${childId}/feeding/restrictions`, {
        method: 'POST', body: JSON.stringify(body),
      }),
      deactivate:  (childId, id)        => request(`/api/children/${childId}/feeding/restrictions/${id}`, {
        method: 'DELETE',
      }),
    },

    inventory: {
      list:    (classroomId)        => request(`/api/classrooms/${classroomId}/inventory`),
      set:     (classroomId, items) => request(`/api/classrooms/${classroomId}/inventory`, {
        method: 'PUT', body: JSON.stringify({ items }),
      }),
      alerts:  (classroomId)        => request(`/api/classrooms/${classroomId}/inventory/alerts`),
    },
    
  },
    medications: {
    list: (childId) =>
      request(`/api/children/${childId}/medications`),
    create: (childId, body) =>
      request(`/api/children/${childId}/medications`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    dosesByMedication: (medicationId) =>
      request(`/api/medications/${medicationId}/doses`),
    dosesForChildDate: (childId, date) =>
      request(`/api/children/${childId}/medications/doses?date=${encodeURIComponent(date)}`),
    dosesForClassroomDate: (classroomId, date) =>
      request(`/api/classrooms/${classroomId}/medications?date=${encodeURIComponent(date)}`),
    updateDose: (doseId, body) =>
      request(`/api/medication-doses/${doseId}`, {
        method: 'PUT', body: JSON.stringify(body),
      }),
    addDoseEvent: (doseId, body) =>
      request(`/api/medication-doses/${doseId}/events`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    childEvents: (childId) =>
      request(`/api/children/${childId}/medications/events`),
    update: (childId, medicationId, body) =>
      request(`/api/children/${childId}/medications/${medicationId}`, {
        method: 'PUT', body: JSON.stringify(body),
      }),
    remove: (childId, medicationId) =>
      request(`/api/children/${childId}/medications/${medicationId}`, {
        method: 'DELETE',
      }),
          todayForChild: (childId, date) =>
      request(`/api/children/${childId}/medications/today${date ? `?date=${encodeURIComponent(date)}` : ''}`),
    todayForClassroom: (classroomId, date) =>
      request(`/api/classrooms/${classroomId}/medications/today${date ? `?date=${encodeURIComponent(date)}` : ''}`),
    registerUnified: (childId, body) =>
      request(`/api/children/${childId}/medications/today/register`, {
        method: 'POST', body: JSON.stringify(body),
      }),
  },
    nursing: {
    interventions: {
      listForChild: (childId, { from, to } = {}) => {
        const q = new URLSearchParams();
        if (from) q.set('from', from);
        if (to)   q.set('to', to);
        return request(`/api/children/${childId}/nursing/interventions${q.toString() ? `?${q}` : ''}`);
      },
      create: (childId, body) =>
        request(`/api/children/${childId}/nursing/interventions`, {
          method: 'POST', body: JSON.stringify(body),
        }),
      listByDate: (date) =>
        request(`/api/nursing/interventions?date=${encodeURIComponent(date)}`),
    },
    reports: {
      listForChild: (childId, { status, from, to } = {}) => {
        const q = new URLSearchParams({ childId });
        if (status) q.set('status', status);
        if (from)   q.set('from', from);
        if (to)     q.set('to', to);
        return request(`/api/nursing/reports?${q}`);
      },
      list: ({ status, childId, from, to } = {}) => {
        const q = new URLSearchParams();
        if (status)  q.set('status', status);
        if (childId) q.set('childId', childId);
        if (from)    q.set('from', from);
        if (to)      q.set('to', to);
        return request(`/api/nursing/reports${q.toString() ? `?${q}` : ''}`);
      },
      create: (childId, body) =>
        request(`/api/children/${childId}/nursing/reports`, {
          method: 'POST', body: JSON.stringify(body),
        }),
      attend: (id, body) =>
        request(`/api/nursing/reports/${id}/attend`, {
          method: 'PUT', body: JSON.stringify(body),
        }),
    },
  },

  incidents: {
    listForChild: (childId, { status, severity, from, to } = {}) => {
      const q = new URLSearchParams();
      if (status)   q.set('status', status);
      if (severity) q.set('severity', severity);
      if (from)     q.set('from', from);
      if (to)       q.set('to', to);
      return request(`/api/children/${childId}/incidents${q.toString() ? `?${q}` : ''}`);
    },
    create: (childId, body) =>
      request(`/api/children/${childId}/incidents`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    list: ({ status, severity, from, to } = {}) => {
      const q = new URLSearchParams();
      if (status)   q.set('status', status);
      if (severity) q.set('severity', severity);
      if (from)     q.set('from', from);
      if (to)       q.set('to', to);
      return request(`/api/incidents${q.toString() ? `?${q}` : ''}`);
    },
    get: (id) => request(`/api/incidents/${id}`),
    close: (id, body) =>
      request(`/api/incidents/${id}/close`, {
        method: 'POST', body: JSON.stringify(body || {}),
      }),
  },

  anthropometrics: {
    listForChild: (childId, { from, to } = {}) => {
      const q = new URLSearchParams();
      if (from) q.set('from', from);
      if (to)   q.set('to', to);
      return request(`/api/children/${childId}/anthropometrics${q.toString() ? `?${q}` : ''}`);
    },
    last: (childId) => request(`/api/children/${childId}/anthropometrics/last`),
    create: (childId, body) =>
      request(`/api/children/${childId}/anthropometrics`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    update: (id, body) =>
      request(`/api/anthropometrics/${id}`, {
        method: 'PUT', body: JSON.stringify(body),
      }),
    listByMonth: ({ year, month } = {}) => {
      const q = new URLSearchParams();
      if (year)  q.set('year', year);
      if (month) q.set('month', month);
      return request(`/api/anthropometrics${q.toString() ? `?${q}` : ''}`);
    },
  },

  nursingReports: {
    create: (childId, body) =>
      request(`/api/children/${childId}/nursing-reports`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    list: ({ status, childId } = {}) => {
      const q = new URLSearchParams();
      if (status)  q.set('status', status);
      if (childId) q.set('childId', childId);
      return request(`/api/nursing-reports${q.toString() ? `?${q}` : ''}`);
    },
    attend: (id, body) =>
      request(`/api/nursing-reports/${id}/attend`, {
        method: 'PUT', body: JSON.stringify(body),
      }),
  },
      pickup: {
    validate: (childId, body) =>
      request(`/api/children/${childId}/pickup/validate`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    checkout: (childId, body) =>
      request(`/api/children/${childId}/checkouts/authorize`, {
        method: 'POST', body: JSON.stringify(body),
      }),
    attempts: (childId, { from, to } = {}) => {
      const q = new URLSearchParams();
      if (from) q.set('from', from);
      if (to)   q.set('to', to);
      return request(`/api/children/${childId}/pickup/attempts${q.toString() ? `?${q}` : ''}`);
    },
    restrainingOrders: {
      list:        (childId)       => request(`/api/children/${childId}/restraining-orders`),
      create:      (childId, body) => request(`/api/children/${childId}/restraining-orders`, {
        method: 'POST', body: JSON.stringify(body),
      }),
      deactivate:  (childId, id)   => request(`/api/children/${childId}/restraining-orders/${id}`, {
        method: 'DELETE',
      }),
    },
    listDailyPdfs: (params) => {
      const q = new URLSearchParams();
      if (params.from) q.set('from', params.from);
      if (params.to) q.set('to', params.to);
      // Si el query está vacío, no ponemos el signo de interrogación
      const queryString = q.toString() ? `?${q.toString()}` : '';
      return request(`/api/children/reports/daily-pdfs${queryString}`);
    },
  },
};
