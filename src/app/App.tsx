import { Route, Routes } from 'react-router-dom';
import Landing from './routes/Landing';
import NewCircle from './routes/NewCircle';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/new" element={<NewCircle />} />
    </Routes>
  );
}
