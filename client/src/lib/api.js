import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });

const read = (request) => request.then((response) => response.data);

export const getDashboard = () => read(api.get('/dashboard'));
export const getChecklist = () => read(api.get('/checklist'));
export const getProject = (id) => read(api.get(`/projects/${id}`));
export const createProject = (data) => read(api.post('/projects', data));
export const updateProject = (id, data) => read(api.put(`/projects/${id}`, data));
export const deleteProject = (id) => read(api.delete(`/projects/${id}`));
export const getAssessments = (projectId) => read(api.get('/assessments', { params: { projectId } }));
export const getAssessment = (id) => read(api.get(`/assessments/${id}`));
export const createAssessment = (data) => read(api.post('/assessments', data));
export const compareAssessments = (from, to) => read(api.get('/assessments/compare', { params: { from, to } }));

// Turns any failed request into { message, fields } for the page to show.
export function readError(error) {
  const data = error.response?.data;
  return {
    message: data?.message ?? 'The ShipSafe server is not answering. Check that it is running, then try again.',
    fields: data?.fields ?? {},
  };
}
