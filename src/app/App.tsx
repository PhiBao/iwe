import { Route, Routes } from 'react-router-dom';
import Landing from './routes/Landing';
import MemberView from './routes/MemberView';
import NewCircle from './routes/NewCircle';
import Tray from './routes/Tray';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/new" element={<NewCircle />} />
      <Route path="/c/:id/tray" element={<Tray />} />
      <Route path="/m/:token" element={<MemberView />} />
    </Routes>
  );
}
