import { Link } from "react-router-dom";
import logo from "./logo.png";
import "./Header.css";

function Header() {
  const isAuthenticated = !!sessionStorage.getItem("isAuthenticated");

  return (
    <div>
      <link rel="preconnect" href="https://fonts.gstatic.com" />
      <link
        href="https://fonts.googleapis.com/css2?family=Lora&family=Nunito+Sans:ital,opsz,wght@0,6..12,200;0,6..12,300;0,6..12,800;1,6..12,1000&display=swap"
        rel="stylesheet"
      />
      <h1>
        {isAuthenticated ? (
          <Link to="/menu">
            <img src={logo} alt="WeLearn Logo" />
            WeLearn
          </Link>
        ) : (
          <Link to="/">
            <img src={logo} alt="WeLearn Logo" />
            WeLearn
          </Link>
        )}
      </h1>
    </div>
  );
}

export default Header;
