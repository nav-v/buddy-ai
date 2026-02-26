"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Color, Mesh, Program, Renderer, Triangle } from "ogl";
import { cn } from "@/lib/utils";

export function useAudioLevel() {
    const levelRef = useRef(0);
    const streamRef = useRef<MediaStream | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const ctxRef = useRef<AudioContext | null>(null);
    const rafRef = useRef<number>(0);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const stop = useCallback(() => {
        cancelAnimationFrame(rafRef.current);
        ctxRef.current?.close();
        streamRef.current?.getTracks().forEach((t) => t.stop());
    }, []);

    const start = useCallback(async () => {
        stop();
        try {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            ctxRef.current = ctx;
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 1024;
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            const source = ctx.createMediaStreamSource(stream);
            source.connect(analyser);
            analyserRef.current = analyser;

            const data = new Uint8Array(analyser.frequencyBinCount);
            const tick = () => {
                analyser.getByteFrequencyData(data);
                const avg = data.reduce((a, b) => a + b, 0) / data.length;
                const norm = Math.min(1, Math.max(0, (avg - 16) / 90));
                levelRef.current += (norm - levelRef.current) * 0.15;
                rafRef.current = requestAnimationFrame(tick);
            };
            tick();
            setReady(true);
        } catch (err: any) {
            setError(err.message);
        }
    }, [stop]);

    useEffect(() => stop, [stop]);

    return { levelRef, ready, error, start, stop };
}

const vertexShader = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0, 1);
}
`;

const fragmentShader = `
precision highp float;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uResolution;
uniform vec2 uMouse;
uniform float uAmplitude;
varying vec2 vUv;
void main() { 
  float mr = min(uResolution.x, uResolution.y);
  vec2 uv = (vUv * 2.0 - 1.0) * uResolution.xy / mr;
  float d = -uTime * 0.5;
  float a = 0.0;
  for (float i = 0.0; i < 8.0; ++i) {
    a += cos(i - d - a * uv.x);
    d += sin(uv.y * i + a);
  }
  float t1 = sin(a + d) * 0.5 + 0.5;
  float t2 = sin(a - d) * 0.5 + 0.5;

  vec3 c1 = vec3(0.87, 0.74, 0.65); // Peach / Tan
  vec3 c2 = vec3(0.96, 0.93, 0.90); // Cream / Ivory
  vec3 c3 = vec3(0.70, 0.53, 0.45); // Warm Brown
  
  vec3 finalCol = mix(c1, c2, t1);
  // Add some marble vein structures by using t2 moderately
  finalCol = mix(finalCol, c3, t2 * 0.6);

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

export function Iridescence({ color = [1.0, 0.7, 0.5], speed = 0.1, amplitude = 0.1 }) {
    const container = useRef<HTMLDivElement | null>(null);
    const programRef = useRef<Program | null>(null);
    const rendererRef = useRef<Renderer | null>(null);

    useEffect(() => {
        if (!container.current) return;
        const renderer = new Renderer({ alpha: true });
        rendererRef.current = renderer;
        const { gl } = renderer;
        const geometry = new Triangle(gl);
        const program = new Program(gl, {
            vertex: vertexShader,
            fragment: fragmentShader,
            uniforms: {
                uTime: { value: 0 },
                uColor: { value: new Color(...color) },
                uResolution: { value: new Color(gl.canvas.width, gl.canvas.height, gl.canvas.width / gl.canvas.height) },
                uMouse: { value: new Float32Array([0.5, 0.5]) },
                uAmplitude: { value: amplitude },
            },
        });
        const mesh = new Mesh(gl, { geometry, program });

        const width = container.current.clientWidth || 400;
        const height = container.current.clientHeight || 400;
        renderer.setSize(width, height);
        program.uniforms.uResolution.value = new Color(width, height, width / height);

        let rafId: number;
        let lastTime = 0;
        let accumulatedTime = 0;
        const animate = (t: number) => {
            if (lastTime === 0) lastTime = t;
            let dt = t - lastTime;
            lastTime = t;

            if (dt > 100) dt = 16;

            accumulatedTime += (dt * 0.001) * (speedRef.current || 0.1);
            program.uniforms.uTime.value = accumulatedTime;
            renderer.render({ scene: mesh });
            rafId = requestAnimationFrame(animate);
        };
        rafId = requestAnimationFrame(animate);
        container.current.appendChild(gl.canvas);
        programRef.current = program;

        const handleResize = () => {
            if (!container.current) return;
            const w = container.current.clientWidth;
            const h = container.current.clientHeight;
            renderer.setSize(w, h);
            program.uniforms.uResolution.value = new Color(w, h, w / h);
        };
        window.addEventListener("resize", handleResize);

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener("resize", handleResize);
            const ext = gl.getExtension("WEBGL_lose_context");
            if (ext) ext.loseContext();
            if (container.current && gl.canvas.parentNode === container.current) {
                container.current.removeChild(gl.canvas);
            }
        };
    }, []);

    const speedRef = useRef(speed);
    useEffect(() => {
        speedRef.current = speed;
        if (programRef.current) {
            programRef.current.uniforms.uColor.value = new Color(...color);
            programRef.current.uniforms.uAmplitude.value = amplitude;
        }
    }, [color, speed, amplitude]);

    return <div ref={container} className="w-full h-full" />;
}

export interface VoiceOrbProps {
    isThinking?: boolean;
    className?: string;
    onClick?: () => void;
}

export function VoiceOrb({ isThinking = false, className, onClick }: VoiceOrbProps) {
    const [level, setLevel] = useState(0);

    useEffect(() => {
        let raf = 0;
        // Since we are no longer using mic level, we comment this out or use a fake level.
        // const update = () => { ... };
        return () => cancelAnimationFrame(raf);
    }, []);

    // Transition smoothly between thinking and idle speeds
    const [slowedSpeed, setSlowedSpeed] = useState(0.02);

    useEffect(() => {
        let animationFrame: number;
        const adjustSpeed = () => {
            const targetSpeed = isThinking ? 1.5 : 0.02;
            setSlowedSpeed((current) => {
                const diff = targetSpeed - current;
                return current + diff * 0.05;
            });
            animationFrame = requestAnimationFrame(adjustSpeed);
        };
        animationFrame = requestAnimationFrame(adjustSpeed);
        return () => cancelAnimationFrame(animationFrame);
    }, [isThinking]);

    // Removed handleInteraction
    // Microphone is disabled per user request since orb should not be clickable

    const amplitude = (isThinking ? 0.3 : 0.05) + level * 1.5;
    const speed = slowedSpeed + level * 0.8;
    const scale = 1 + level * 0.15;
    const glowOpacity = isThinking ? 0.35 + level * 2 : 0.15 + level * 2;

    const col: [number, number, number] = [1.0, 1.0, 1.0];

    return (
        <div
            className={cn("relative flex items-center justify-center", className)}
        >
            <div className="absolute inset-0 rounded-full bg-[#E8DCC0] blur-[50px]" style={{ opacity: glowOpacity, transition: "opacity 0.3s" }} />
            <div
                className="relative h-full w-full rounded-full overflow-hidden"
                style={{
                    transform: `scale(${scale})`,
                    transition: "transform 0.12s ease-out",
                    mixBlendMode: "multiply"
                }}
            >
                <Iridescence amplitude={amplitude} speed={speed} color={col} />
            </div>
        </div>
    );
}
