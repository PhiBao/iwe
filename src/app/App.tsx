import { Route, Routes } from 'react-router-dom';
import Circle from './routes/Circle';
import Demo from './routes/Demo';
import Landing from './routes/Landing';
import MemberView from './routes/MemberView';
import Members from './routes/Members';
import NewCircle from './routes/NewCircle';
import NotFound from './routes/NotFound';
import Statement from './routes/Statement';
import Tray from './routes/Tray';
import Verify from './routes/Verify';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/demo" element={<Demo />} />
      <Route path="/new" element={<NewCircle />} />
      <Route path="/c/:id" element={<Circle />} />
      <Route path="/c/:id/tray" element={<Tray />} />
      <Route path="/c/:id/members" element={<Members />} />
      <Route path="/c/:id/verify" element={<Verify />} />
      <Route path="/c/:id/statement" element={<Statement />} />
      <Route path="/v/:id" element={<Verify />} />
      <Route path="/m/:token" element={<MemberView />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
