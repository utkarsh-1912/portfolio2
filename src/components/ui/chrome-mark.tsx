'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

/*
 * The </> mark as a distance field: one bracket mirrored across both axes, plus the slash.
 * That's two cheap shapes, so it stays light enough to ray-march on a phone.
 */
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime, uSpread, uSpin; uniform mat3 uRot; uniform vec3 uAccent;

float slab(vec2 q, float r){ return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
float map(vec3 p){
  vec2 q=abs(p.xy)-vec2(uSpread,0.);
  vec2 a=vec2(1.62,0.), ba=vec2(-.72,.86), pa=q-a;
  float d=length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-.05;
  float brackets=slab(vec2(d,abs(p.z)-.09),.16);
  vec2 ax=vec2(.2747,.9615);
  float u=dot(p.xy,ax), v=dot(p.xy,vec2(ax.y,-ax.x));
  float c=cos(uSpin), s=sin(uSpin);
  vec2 vz=abs(mat2(c,-s,s,c)*vec2(v,p.z))-vec2(.05,.09);
  float slash=slab(vec2(max(vz.x,vz.y)>0.?length(max(vz,0.)):max(vz.x,vz.y),abs(u)-1.08),.16);
  return min(brackets,slash);
}
vec3 normal(vec3 p){
  vec2 e=vec2(.002,-.002);
  return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
}
/* A studio made of soft light strips; the bend in the bands is what reads as liquid metal */
vec3 studio(vec3 r, vec3 p, float ndv){
  float w=r.y*2.6+r.x*1.5+.5*sin(p.x*1.4+p.y*1.1+uTime*.2)+.55*sin(r.x*3.2+uTime*.35)+.35*sin(r.z*4.-uTime*.22);
  float band=.5+.5*sin(w*2.1);
  vec3 film=.5+.5*cos(6.2831*(w*.21+ndv*.55+vec3(.02,.3,.62)));
  vec3 deep=uAccent*uAccent*.32+vec3(.015,.01,.04);
  vec3 c=mix(deep,mix(uAccent,film,.45),smoothstep(.08,.5,band));
  c=mix(c,vec3(1.,.985,1.),smoothstep(.58,.9,band));
  c+=pow(max(dot(r,normalize(vec3(.4,.8,.45))),0.),24.)*.9;
  return c;
}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.x,uRes.y);
  vec3 ro=uRot*vec3(0.,0.,7.), rd=uRot*normalize(vec3(uv*2.2,-7.));
  float t=4.6, near=1e3, nt=t; bool hit=false;
  for(int i=0;i<52;i++){
    float d=map(ro+rd*t);
    if(d<near){near=d;nt=t;}
    if(d<.0015){hit=true;break;}
    t+=d*.95;
    if(t>9.6)break;
  }
  float px=2.2*2./min(uRes.x,uRes.y);
  float alpha=hit?1.:1.-smoothstep(0.,px*1.4,near);
  if(alpha<=0.){gl_FragColor=vec4(0.);return;}
  vec3 p=ro+rd*(hit?t:nt), n=normal(p), v=-rd;
  float ndv=clamp(dot(n,v),0.,1.);
  /* v * M is M-transpose * v: back to world space, so the lights stay put while the mark turns */
  vec3 c=studio(reflect(rd,n)*uRot,p,ndv);
  float fres=pow(1.-ndv,3.);
  c=mix(c,vec3(1.),fres*.35);
  gl_FragColor=vec4(clamp(c,0.,1.)*alpha,alpha);
}`;

/** Reads an "H S% L%" token as RGB, so the metal picks up the current theme's accent. */
function tokenRgb(el: Element, token: string): [number, number, number] {
    const [h, s, l] = getComputedStyle(el).getPropertyValue(token).split(/[\s%]+/).filter(Boolean).map(Number);
    if ([h, s, l].some((n) => !Number.isFinite(n))) return [0.35, 0.1, 1];
    const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
    const f = (n: number) => {
        const k = (n + h / 30) % 12;
        return l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    return [f(0), f(8), f(4)];
}

/** Rotation about x then y, column-major for WebGL. */
function rotation(x: number, y: number) {
    const [cx, sx, cy, sy] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y)];
    return new Float32Array([cy, 0, -sy, sx * sy, cx, sx * cy, cx * sy, -sx, cx * cy]);
}

const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

/**
 * The logo as a slowly turning piece of iridescent chrome, drawn live with WebGL.
 * It leans toward the pointer, and its brackets part with scroll: `leave` opens them as the
 * page scrolls away (hero), `enter` closes them as it arrives (contact).
 *
 * Decorative and careful with the battery: it only runs while on screen, lowers its own
 * resolution on slow devices, holds one still frame under reduced motion, and leaves the flat
 * SVG mark in place when WebGL isn't available.
 */
export function ChromeMark({ scroll = 'leave', className }: { scroll?: 'leave' | 'enter'; className?: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [live, setLive] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
        if (!gl) return;

        const program = gl.createProgram()!;
        for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
            const shader = gl.createShader(type)!;
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            if (!gl.isContextLost()) console.warn('ChromeMark shader failed', gl.getProgramInfoLog(program));
            return;
        }
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const position = gl.getAttribLocation(program, 'p');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        const u = Object.fromEntries(['uRes', 'uTime', 'uSpread', 'uSpin', 'uRot', 'uAccent'].map((n) => [n, gl.getUniformLocation(program, n)]));

        const still = matchMedia('(prefers-reduced-motion: reduce)');
        const pointer = { x: 0, y: 0 };
        const lean = { x: 0, y: 0 };
        let quality = 1;
        let frame = 0;
        let last = 0;
        let clock = 0;
        let slow = 0;
        let spread = scroll === 'enter' ? 0.32 : 0;
        let visible = false;
        // Where the canvas sits in the page. Measured when that can change, not on every frame
        let middle = 0;
        let drawn = 0;
        let active = 0;

        const paint = () => gl.uniform3fv(u.uAccent, tokenRgb(canvas, '--chrome'));
        const resize = () => {
            const size = Math.round(Math.min(canvas.clientWidth * Math.min(devicePixelRatio, 1.5), 720) * quality);
            if (!size) return;
            const box = canvas.getBoundingClientRect();
            middle = box.top + scrollY + box.height / 2;
            canvas.width = canvas.height = size;
            gl.viewport(0, 0, size, size);
            gl.uniform2f(u.uRes, size, size);
        };

        const draw = () => {
            const target = still.matches ? 0
                : scroll === 'leave' ? clamp01(scrollY / innerHeight) * 0.32
                : clamp01((middle - scrollY - innerHeight * 0.5) / (innerHeight * 0.6)) * 0.32;
            spread += (target - spread) * 0.12;
            lean.x += (pointer.x - lean.x) * 0.06;
            lean.y += (pointer.y - lean.y) * 0.06;
            gl.uniform1f(u.uTime, clock);
            gl.uniform1f(u.uSpread, spread);
            gl.uniform1f(u.uSpin, clock * 0.55 + spread * 7);
            gl.uniformMatrix3fv(u.uRot, false, rotation(0.3 + Math.sin(clock * 0.4) * 0.12 + lean.y * 0.35, -0.5 + Math.sin(clock * 0.27) * 0.38 + lean.x * 0.5 + spread * 1.4));
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        const loop = (now: number) => {
            const dt = last ? now - last : 16;
            last = now;
            clock += Math.min(dt, 50) / 1000;
            // Full speed while the visitor scrolls or moves the pointer; half that is plenty for the slow turn
            if (now - active < 700 || now - drawn > 30) {
                drawn = now;
                draw();
            }
            // Several slow frames in a row: drop the resolution a step, and give up animating if that isn't enough
            slow = dt > 34 ? slow + 1 : Math.max(0, slow - 1);
            if (slow > 14) {
                slow = 0;
                if (quality <= 0.45) return void (frame = 0);
                quality *= 0.75;
                resize();
            }
            frame = requestAnimationFrame(loop);
        };
        // Resizes and theme changes come in bursts: repaint once, on the next frame, and only if on screen
        let queued = 0;
        const redraw = () => {
            if (visible && !queued) queued = requestAnimationFrame(() => { queued = 0; draw(); });
        };
        const sync = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            last = 0;
            if (!visible) return;
            if (still.matches) redraw();
            else frame = requestAnimationFrame(loop);
        };

        const onPointer = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            pointer.x = (e.clientX / innerWidth) * 2 - 1;
            pointer.y = (e.clientY / innerHeight) * 2 - 1;
            active = performance.now();
        };
        const onScroll = () => { active = performance.now(); };
        const onLost = () => { cancelAnimationFrame(frame); setLive(false); };

        paint();
        resize();

        const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resize(); sync(); if (visible) setLive(true); }, { rootMargin: '100px' });
        const ro = new ResizeObserver(() => { resize(); redraw(); });
        const theme = new MutationObserver(() => { paint(); redraw(); });
        io.observe(canvas);
        ro.observe(canvas);
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-experience'] });
        still.addEventListener('change', sync);
        canvas.addEventListener('webglcontextlost', onLost);
        window.addEventListener('pointermove', onPointer, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            cancelAnimationFrame(queued);
            io.disconnect();
            ro.disconnect();
            theme.disconnect();
            still.removeEventListener('change', sync);
            canvas.removeEventListener('webglcontextlost', onLost);
            window.removeEventListener('pointermove', onPointer);
            window.removeEventListener('scroll', onScroll);
        };
    }, [scroll]);

    return (
        <div aria-hidden="true" className={cn('pointer-events-none relative aspect-square', className)}>
            <svg viewBox="0 0 24 24" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={cn('absolute inset-[14%] transition-opacity duration-700', live && 'opacity-0')}>
                <path d="m18 16 4-4-4-4M6 8l-4 4 4 4" className="stroke-foreground/15" />
                <path d="m14.5 4-5 16" className="stroke-primary/40" />
            </svg>
            <canvas ref={canvasRef} className={cn('absolute inset-0 h-full w-full transition-opacity duration-1000', live ? 'opacity-100' : 'opacity-0')} />
        </div>
    );
}
