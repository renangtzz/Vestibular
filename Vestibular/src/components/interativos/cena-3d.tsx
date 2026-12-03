"use client";

/**
 * Cenas three.js (carregadas só no navegador, sob demanda, por tres-d.tsx).
 * Arraste para girar, pinça/roda para aproximar.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { corDoTema } from "./base";
import { COR_ELEMENTO, RAIO_ELEMENTO, type Molecula } from "./dados/moleculas";

type Tres = {
  cena: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controles: OrbitControls;
  grupo: THREE.Group;
};

/** Cria renderizador, câmera, luzes e controles; devolve a cena para preencher. */
function useTres(girar: boolean, distancia: number) {
  const caixa = useRef<HTMLDivElement>(null);
  const tres = useRef<Tres | null>(null);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";

    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1000);
    camera.position.set(distancia * 0.75, distancia * 0.45, distancia);
    cena.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1.6));
    const sol = new THREE.DirectionalLight(0xffffff, 2.2);
    sol.position.set(5, 8, 6);
    cena.add(sol);
    const contra = new THREE.DirectionalLight(0x88aaff, 0.6);
    contra.position.set(-6, -3, -5);
    cena.add(contra);

    const grupo = new THREE.Group();
    cena.add(grupo);

    const controles = new OrbitControls(camera, renderer.domElement);
    controles.enableDamping = true;
    controles.enablePan = false;
    controles.autoRotateSpeed = 1.6;
    controles.minDistance = distancia * 0.3;
    controles.maxDistance = distancia * 3;
    tres.current = { cena, camera, controles, grupo };

    const redimensionar = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = `${w}px`;
      renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    redimensionar();
    const ro = new ResizeObserver(redimensionar);
    ro.observe(el);

    // Só anima quando visível na tela (economiza bateria no celular).
    let visivel = true;
    const io = new IntersectionObserver(([e]) => (visivel = e.isIntersecting));
    io.observe(el);
    let id = 0;
    const laco = () => {
      id = requestAnimationFrame(laco);
      if (!visivel) return;
      controles.update();
      renderer.render(cena, camera);
    };
    laco();

    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      io.disconnect();
      controles.dispose();
      limpar(grupo);
      renderer.dispose();
      renderer.domElement.remove();
      tres.current = null;
    };
  }, [distancia]);

  useEffect(() => {
    if (tres.current) tres.current.controles.autoRotate = girar;
  });

  return { caixa, tres };
}

function limpar(g: THREE.Object3D) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
  });
  g.clear();
}

/* ================================================================ sólidos */

export type Forma = "cubo" | "paralelepipedo" | "prisma" | "piramide" | "cilindro" | "cone" | "esfera" | "tronco";

export interface DimensoesSolido {
  a: number; // aresta / raio / comprimento
  b: number; // largura / raio menor (tronco)
  h: number; // altura
  lados: number;
}

export default function CenaSolido({
  forma,
  d,
  arestas,
  girar,
  altura = 320,
}: {
  forma: Forma;
  d: DimensoesSolido;
  arestas: boolean;
  girar: boolean;
  altura?: number;
}) {
  const { caixa, tres } = useTres(girar, 6.5);

  useEffect(() => {
    const t = tres.current;
    if (!t) return;
    limpar(t.grupo);
    let geo: THREE.BufferGeometry;
    const n = Math.max(3, Math.round(d.lados));
    const raioPoligono = (lado: number) => lado / (2 * Math.sin(Math.PI / n));
    switch (forma) {
      case "cubo": geo = new THREE.BoxGeometry(d.a, d.a, d.a); break;
      case "paralelepipedo": geo = new THREE.BoxGeometry(d.a, d.h, d.b); break;
      case "prisma": geo = new THREE.CylinderGeometry(raioPoligono(d.a), raioPoligono(d.a), d.h, n); break;
      case "piramide": geo = new THREE.ConeGeometry(raioPoligono(d.a), d.h, n); break;
      case "cilindro": geo = new THREE.CylinderGeometry(d.a, d.a, d.h, 64); break;
      case "cone": geo = new THREE.ConeGeometry(d.a, d.h, 64); break;
      case "tronco": geo = new THREE.CylinderGeometry(d.b, d.a, d.h, 64); break;
      default: geo = new THREE.SphereGeometry(d.a, 48, 32);
    }
    const cor = new THREE.Color(corDoTema("--marca"));
    const mat = new THREE.MeshStandardMaterial({ color: cor, transparent: true, opacity: 0.78, roughness: 0.45, metalness: 0.05, side: THREE.DoubleSide });
    const malha = new THREE.Mesh(geo, mat);
    t.grupo.add(malha);
    if (arestas) {
      const linhas = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, forma === "esfera" ? 1 : 20),
        new THREE.LineBasicMaterial({ color: new THREE.Color(corDoTema("--texto", "#e7ecf5")) }),
      );
      t.grupo.add(linhas);
      if (forma === "esfera" || forma === "cilindro" || forma === "cone" || forma === "tronco") {
        const fio = new THREE.LineSegments(
          new THREE.WireframeGeometry(geo),
          new THREE.LineBasicMaterial({ color: new THREE.Color(corDoTema("--texto", "#e7ecf5")), transparent: true, opacity: 0.12 }),
        );
        t.grupo.add(fio);
      }
    }
    // Eixo da altura, tracejado, para sólidos com altura.
    if (forma !== "cubo" && forma !== "esfera" && forma !== "paralelepipedo") {
      const pts = [new THREE.Vector3(0, -d.h / 2, 0), new THREE.Vector3(0, d.h / 2, 0)];
      const eixo = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: new THREE.Color(corDoTema("--aviso", "#ffc861")), dashSize: 0.2, gapSize: 0.15 }));
      eixo.computeLineDistances();
      t.grupo.add(eixo);
    }
  }, [forma, d.a, d.b, d.h, d.lados, arestas, tres]);

  return <div ref={caixa} style={{ height: altura }} className="w-full cursor-grab active:cursor-grabbing" />;
}

/* ================================================================ moléculas */

export function CenaMolecula({ molecula, girar, altura = 320, rotulos }: { molecula: Molecula; girar: boolean; altura?: number; rotulos: boolean }) {
  const raio = Math.max(...molecula.atomos.map((a) => Math.hypot(a.x, a.y, a.z)), 1);
  const { caixa, tres } = useTres(girar, Math.max(3.4, raio * 3.4));
  const camada = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = tres.current;
    if (!t) return;
    limpar(t.grupo);
    const esfera = new THREE.SphereGeometry(1, 32, 20);
    const materiais = new Map<string, THREE.MeshStandardMaterial>();
    const mat = (el: string) => {
      if (!materiais.has(el)) materiais.set(el, new THREE.MeshStandardMaterial({ color: COR_ELEMENTO[el] ?? "#ff69b4", roughness: 0.35, metalness: 0.05 }));
      return materiais.get(el)!;
    };
    for (const a of molecula.atomos) {
      const m = new THREE.Mesh(esfera, mat(a.el));
      const r = (RAIO_ELEMENTO[a.el] ?? 0.7) * (molecula.escalaAtomos ?? 0.42);
      m.scale.setScalar(r);
      m.position.set(a.x, a.y, a.z);
      t.grupo.add(m);
    }
    const cilindro = new THREE.CylinderGeometry(0.07, 0.07, 1, 12);
    const corLig = new THREE.MeshStandardMaterial({ color: "#9aa6bd", roughness: 0.5 });
    const cima = new THREE.Vector3(0, 1, 0);
    for (const [i, j, ordem = 1] of molecula.ligacoes) {
      const A = new THREE.Vector3(molecula.atomos[i].x, molecula.atomos[i].y, molecula.atomos[i].z);
      const B = new THREE.Vector3(molecula.atomos[j].x, molecula.atomos[j].y, molecula.atomos[j].z);
      const dir = B.clone().sub(A);
      const comp = dir.length();
      // deslocamento lateral para ligações duplas/triplas
      let lado = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1));
      if (lado.lengthSq() < 1e-6) lado = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0));
      lado.normalize().multiplyScalar(0.16);
      const desl = ordem === 1 ? [0] : ordem === 2 ? [-0.5, 0.5] : [-1, 0, 1];
      for (const k of desl) {
        const m = new THREE.Mesh(cilindro, corLig);
        m.scale.set(ordem > 1 ? 0.75 : 1, comp, ordem > 1 ? 0.75 : 1);
        m.position.copy(A.clone().add(B).multiplyScalar(0.5).add(lado.clone().multiplyScalar(k)));
        m.quaternion.setFromUnitVectors(cima, dir.clone().normalize());
        t.grupo.add(m);
      }
    }
  }, [molecula, tres]);

  // Rótulos dos átomos acompanham a rotação (projeção a cada quadro).
  useEffect(() => {
    if (!rotulos) return;
    let id = 0;
    const v = new THREE.Vector3();
    const laco = () => {
      id = requestAnimationFrame(laco);
      const t = tres.current;
      const div = camada.current;
      const el = caixa.current;
      if (!t || !div || !el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      molecula.atomos.forEach((a, i) => {
        const s = div.children[i] as HTMLElement | undefined;
        if (!s) return;
        v.set(a.x, a.y, a.z).project(t.camera);
        s.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
        s.style.zIndex = String(Math.round((1 - v.z) * 1000));
      });
    };
    laco();
    return () => cancelAnimationFrame(id);
  }, [rotulos, molecula, tres, caixa]);

  return (
    <div className="relative overflow-hidden" style={{ height: altura }}>
      <div ref={caixa} className="h-full w-full cursor-grab active:cursor-grabbing" />
      {rotulos && (
        <div ref={camada} className="pointer-events-none absolute inset-0" aria-hidden>
          {molecula.atomos.map((a, i) => (
            <span key={i} className="absolute left-0 top-0 font-mono text-xs font-semibold text-white [text-shadow:0_0_3px_#000,0_0_2px_#000]">
              {a.el}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
