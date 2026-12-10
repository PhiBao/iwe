import { Route, Routes } from 'react-router-dom';
import Circle from './routes/Circle';
import Landing from './routes/Landing';
import MemberView from './routes/MemberView';
import Members from './routes/Members';
import NewCircle from './routes/NewCircle';
import Tray from './routes/Tray';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/new" element={<NewCircle />} />
      <Route path="/c/:id" element={<Circle />} />
      <Route path="/c/:id/tray" element={<Tray />} />
      <Route path="/c/:id/members" element={<Members />} />
      <Route path="/m/:token" element={<MemberView />} />
    </Routes>
  );
}
