import Export from "../Export";
import Theme from "../Theme";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { PenLine } from "lucide-react";
import Logo from "../Logo";
import LogoutBtn from "./LogoutBtn";

export default function Header() {
  const user = useSelector(state => state.auth.userData);
  const name = user?.name?.trim() || user?.email || "Account";
  const initial = Array.from(name)[0].toLocaleUpperCase();
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const menu = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    const scroll = () => setCompact(window.scrollY > 48);
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);

  useEffect(() => { setOpen(false); }, [location, user]);

  useEffect(() => {
    if (!open) return;
    const close = e => { if (!menu.current?.contains(e.target)) setOpen(false); };
    const escape = e => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <header className={compact ? "compact" : ""}>
    <nav aria-label="Main">
      <Link to="/" aria-label="Zentry home" onClick={() => window.scrollTo(0,0)}><Logo /></Link>
      <div className="links">
        <NavLink className="explore" to="/">Explore</NavLink>
        <Theme />
        {user ? <NavLink to="/all-posts">Library</NavLink> : <Link to="/login" state={{from:location.pathname}}>Sign in</Link>}
        <Link className="pill" to={user ? "/add-post" : "/signup"}>
          <PenLine size={16}/>{user ? "Write" : "Get started"}
        </Link>
        {user && <div className="account" ref={menu}>
          <button className="avatar" ref={toggle} aria-expanded={open} aria-label={"Account for " + name}
            title={name} onClick={() => setOpen(v => !v)}>{initial}</button>
          {open && <div className="profile"><strong>{name}</strong><Export uid={user.$id}/><LogoutBtn /></div>}
        </div>}
      </div>
    </nav>
  </header>;
}
