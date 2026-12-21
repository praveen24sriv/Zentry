import { Moon, Sun } from "lucide-react";
import { useState } from "react";
export default function Theme(){
  const [dark,setDark]=useState(document.documentElement.dataset.theme==="dark");
  const label=dark?"Use light mode":"Use dark mode";
  return <button type="button" className="theme" title={label} aria-label={label} onClick={()=>{
    const next=dark?"light":"dark";
    document.documentElement.dataset.theme=next;
    try {localStorage.setItem("zentry-theme",next)} catch {}
    setDark(!dark);
  }}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
}
