import logo from "../logo.png";
import React from "react";

function Logo({ width = "100px" }) {
  return <img src={logo} alt="Zentry Logo" className="logo" />;
}

export default Logo;
