import { useEffect, useRef } from 'react';

interface ColorBendsProps {
  color?: string;
  speed?: number;
  frequency?: number;
  noise?: number;
  bandWidth?: number;
  rotation?: number;
  fadeTop?: number;
  iterations?: number;
  intensity?: number;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [
        parseInt(result[1], 16) / 255,
        parseInt(result[2], 16) / 255,
        parseInt(result[3], 16) / 255,
      ]
    : [0.66, 0.33, 0.97];
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;

  uniform vec2  u_resolution;
  uniform float u_time;
  uniform vec3  u_color;
  uniform float u_speed;
  uniform float u_frequency;
  uniform float u_noise;
  uniform float u_bandWidth;
  uniform float u_rotation;
  uniform float u_fadeTop;
  uniform int   u_iterations;
  uniform float u_intensity;

  // Simple noise helper
  float hash(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float smoothNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      val += amp * smoothNoise(p);
      p   *= 2.1;
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution;
    uv.y = 1.0 - uv.y;

    // Rotate UV
    float rad = u_rotation * 3.14159265 / 180.0;
    vec2 center = vec2(0.5, 0.5);
    vec2 r = uv - center;
    vec2 ruv = vec2(
      r.x * cos(rad) - r.y * sin(rad),
      r.x * sin(rad) + r.y * cos(rad)
    ) + center;

    // Scrolling axis
    float axis = ruv.x * u_frequency + u_time * u_speed;

    // Add fbm noise warp
    float noiseVal = fbm(ruv * 3.0 + u_time * 0.1) * u_noise * 3.0;
    axis += noiseVal;

    // Band pattern: smooth sine wave bands
    float band = sin(axis * 6.2831853) * 0.5 + 0.5;

    // Narrow the band
    float narrowed = smoothstep(0.5 - u_bandWidth, 0.5, band) -
                     smoothstep(0.5, 0.5 + u_bandWidth, band);
    narrowed = clamp(narrowed, 0.0, 1.0);

    // Color with intensity
    vec3 col = u_color * narrowed * u_intensity;

    // Fade top
    float topFade = 1.0 - smoothstep(0.0, u_fadeTop, uv.y);
    col *= topFade;

    // Vignette toward edges
    float vignette = 1.0 - smoothstep(0.3, 1.0, length(uv - 0.5) * 1.6);
    col *= vignette;

    gl_FragColor = vec4(col, narrowed * u_intensity * topFade);
  }
`;

export function ColorBends({
  color = '#ffffff',
  speed = 0.2,
  frequency = 1.0,
  noise = 0.15,
  bandWidth = 0.14,
  rotation = 90,
  fadeTop = 0.75,
  iterations = 1,
  intensity = 1.3,
  className = '',
}: ColorBendsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const uniformsRef = useRef<Record<string, WebGLUniformLocation | null>>({});
  const startRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    startRef.current = performance.now();

    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) return;
    glRef.current = gl;

    // Compile shaders
    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };

    const vert = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const frag = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram()!;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.useProgram(program);
    programRef.current = program;

    // Full-screen quad
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    // Cache uniform locations
    const uniforms = uniformsRef.current;
    ['u_resolution', 'u_time', 'u_color', 'u_speed', 'u_frequency', 'u_noise',
     'u_bandWidth', 'u_rotation', 'u_fadeTop', 'u_iterations', 'u_intensity'].forEach(
      (name) => { uniforms[name] = gl.getUniformLocation(program, name); },
    );

    // Enable blending for transparency
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const resize = () => {
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const rgb = hexToRgb(color);

    const loop = () => {
      const t = (performance.now() - startRef.current) / 1000;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms['u_resolution'], canvas.width, canvas.height);
      gl.uniform1f(uniforms['u_time'], t);
      gl.uniform3f(uniforms['u_color'], rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(uniforms['u_speed'], speed);
      gl.uniform1f(uniforms['u_frequency'], frequency);
      gl.uniform1f(uniforms['u_noise'], noise);
      gl.uniform1f(uniforms['u_bandWidth'], bandWidth);
      gl.uniform1f(uniforms['u_rotation'], rotation);
      gl.uniform1f(uniforms['u_fadeTop'], fadeTop);
      gl.uniform1i(uniforms['u_iterations'], iterations);
      gl.uniform1f(uniforms['u_intensity'], intensity);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      gl.deleteProgram(program);
    };
  }, [color, speed, frequency, noise, bandWidth, rotation, fadeTop, iterations, intensity]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full ${className}`}
      style={{ display: 'block' }}
    />
  );
}
