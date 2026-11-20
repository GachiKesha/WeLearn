import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import Login from './components/modules/Login';
import Registration from './components/modules/Registration';
import Menu from './components/modules/Menu';
import VideoCall from './components/modules/VideoCall';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/registration" element={<Registration />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/videocall" element={<VideoCall />} />
      </Routes>
    </Router>
  )
}

export default App
