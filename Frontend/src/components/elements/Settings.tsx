import settingLogo from "./settingLogo.png";
import "./setting.css";

function Settings() {
  return (
    <div className="settings-link">
      <a href="#" className="settings">
        <img src={settingLogo} alt="Setting Logo" />
      </a>
    </div>
  );
}
export default Settings;
