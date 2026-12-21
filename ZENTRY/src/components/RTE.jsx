import { useEffect, useRef } from "react";
import { useController } from "react-hook-form";
import Quill from "quill";
import "quill/dist/quill.snow.css";
import DOMPurify from "dompurify";

export default function RTE({name, control, label, defaultValue = ""}) {
  const host = useRef(null);
  const {field: {onChange}} = useController({name, control, defaultValue});
  useEffect(() => {
    const root = host.current;
    const editor = new Quill(root.appendChild(document.createElement("div")), {
      theme: "snow",
      modules: {toolbar: [[{header:[1,2,3,false]}],["bold","italic","underline","link"],[{list:"ordered"},{list:"bullet"}],["blockquote","code-block","clean"]]}
    });
    editor.root.style.minHeight = "260px";
    editor.clipboard.dangerouslyPasteHTML(DOMPurify.sanitize(defaultValue));
    const change = () => onChange(editor.getSemanticHTML());
    editor.on("text-change",change);
    return () => {editor.off("text-change",change); root.replaceChildren();};
  }, [onChange, defaultValue]);
  return <div>{label}<div className="bg-white text-left" ref={host}/></div>;
}
