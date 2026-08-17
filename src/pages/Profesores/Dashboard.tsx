import { useEffect, useState } from "react";
import { api } from "../../services/api";

export default function Dashboard(){
  const [cursos,setCursos]=useState<any[]>([]);
  useEffect(()=>{api.cursos().then(setCursos).catch(console.error)},[]);
  return <><h1>Dashboard</h1><div className="grid"><div className="card"><h3>Cursos registrados</h3><h1>{cursos.length}</h1></div><div className="card"><h3>Frontend</h3><p>React + Vite + TypeScript en Cloudflare Pages</p></div><div className="card"><h3>Backend</h3><p>Cloudflare Workers + Hono + Zod</p></div><div className="card"><h3>Base de datos</h3><p>Cloudflare D1 + Drizzle ORM</p></div></div></>
}
