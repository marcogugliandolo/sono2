'use strict';
/* Vídeo de la portada.
   Se sube tal cual sale del móvil (MOV o MP4, también HEVC y HDR del iPhone) y, si el
   servidor tiene ffmpeg, se prepara para la web: H.264 (lo reproduce cualquier navegador),
   sin sonido, como mucho 20 segundos, 1600 px de ancho (o 720 en el de móvil), colores
   pasados a SDR si venía en HDR y una imagen fija (póster) para mientras carga.
   Sin ffmpeg se usa el archivo tal cual. La conversión va aparte y el panel pregunta
   cómo va, para que no se corte por el tiempo de espera del proxy. */
const { spawn, execFileSync } = require('node:child_process');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const MEDIDAS = { ancho: 1600, movil: 720 };
const CALIDAD = { ancho: '25', movil: '27' };     // crf de H.264: más bajo, más calidad y más peso
const SEGUNDOS = 20;
const trabajos = new Map();

let conFfmpeg = null;
function hayFfmpeg() {
  if (conFfmpeg === null) {
    try {
      execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 8000 });
      execFileSync('ffprobe', ['-version'], { stdio: 'ignore', timeout: 8000 });
      conFfmpeg = true;
    } catch (e) { conFfmpeg = false; }
  }
  return conFfmpeg;
}

function correr(programa, args, limiteMs) {
  return new Promise((resolve, reject) => {
    const p = spawn(programa, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = '';
    let errores = '';
    p.stdout.on('data', (c) => { salida += c; });
    p.stderr.on('data', (c) => { errores = (errores + c).slice(-2000); });
    const reloj = setTimeout(() => p.kill('SIGKILL'), limiteMs);
    p.on('error', (e) => { clearTimeout(reloj); reject(e); });
    p.on('close', (codigo) => {
      clearTimeout(reloj);
      if (codigo === 0) resolve(salida);
      else reject(new Error(programa + ' terminó con ' + codigo + ': ' + errores.trim().split('\n').pop()));
    });
  });
}

/* ¿Viene en HDR? (los iPhone graban así por defecto) */
async function esHdr(archivo) {
  try {
    const t = await correr('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_transfer', '-of', 'csv=p=0', archivo], 30000);
    return /arib-std-b67|smpte2084/.test(t);
  } catch (e) { return false; }
}

function filtros(formato, hdr) {
  const escala = `scale='min(${MEDIDAS[formato]},iw)':-2:flags=lanczos`;
  const sdr = 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv';
  return (hdr ? sdr + ',' : '') + escala + ',fps=30,format=yuv420p';
}

function limpiarViejos() {
  const hace = Date.now() - 3 * 3600000;
  for (const [id, t] of trabajos) if (t.creado < hace) trabajos.delete(id);
}

async function procesar(t, tmp, formato, dirFotos) {
  const video = crypto.randomBytes(16).toString('hex') + '.mp4';
  const poster = crypto.randomBytes(16).toString('hex') + '.jpg';
  const parcial = path.join(dirFotos, video + '.parcial');
  const comun = ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-t', String(SEGUNDOS), '-map', '0:v:0', '-an'];
  const codificar = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', CALIDAD[formato], '-profile:v', 'high',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', '-f', 'mp4', parcial];
  try {
    const hdr = await esHdr(tmp);
    try {
      await correr('ffmpeg', comun.concat(['-vf', filtros(formato, hdr)], codificar), 15 * 60000);
    } catch (e) {
      if (!hdr) throw e;
      // Si este ffmpeg no sabe pasar de HDR a SDR, se convierte sin ese paso (los colores saldrán algo más apagados)
      await correr('ffmpeg', comun.concat(['-vf', filtros(formato, false)], codificar), 15 * 60000);
      t.aviso = 'El vídeo venía en HDR y no se han podido ajustar del todo los colores. Si lo ves apagado, grábalo con HDR desactivado (en el iPhone: Ajustes → Cámara → Grabar vídeo → Vídeo HDR).';
    }
    await fsp.rename(parcial, path.join(dirFotos, video));
    await correr('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', '0.4', '-i', path.join(dirFotos, video),
      '-frames:v', '1', '-q:v', '3', '-f', 'image2', path.join(dirFotos, poster)], 60000);
    const info = await fsp.stat(path.join(dirFotos, video));
    Object.assign(t, { estado: 'listo', video, poster, mb: Math.round(info.size / 104857.6) / 10 });
  } catch (e) {
    console.error('[soño] Vídeo de portada:', e.message);
    fsp.unlink(parcial).catch(() => {});
    Object.assign(t, { estado: 'error', error: 'No se ha podido preparar el vídeo. Prueba con otro (MP4 o MOV).' });
  } finally {
    fsp.unlink(tmp).catch(() => {});
  }
}

/* Guarda el vídeo subido y empieza a prepararlo. Devuelve el número del trabajo */
async function empezar(buf, ext, formato, dirFotos, hevc) {
  limpiarViejos();
  formato = formato === 'movil' ? 'movil' : 'ancho';
  const id = crypto.randomBytes(8).toString('hex');
  const t = { estado: 'procesando', formato, creado: Date.now() };
  trabajos.set(id, t);
  if (!hayFfmpeg()) {
    const video = crypto.randomBytes(16).toString('hex') + '.' + ext;
    await fsp.writeFile(path.join(dirFotos, video), buf);
    Object.assign(t, {
      estado: 'listo', video, poster: null, mb: Math.round(buf.length / 104857.6) / 10,
      aviso: hevc
        ? 'Este servidor no puede convertir vídeos y este está en HEVC (el formato del iPhone): en algunos Android no se verá. Súbelo en «Más compatible» (Ajustes → Cámara → Formatos).'
        : 'Este servidor no puede convertir vídeos, así que se usa tal cual. Si pesa mucho, tardará en cargar en el móvil.'
    });
    return id;
  }
  const tmp = path.join(os.tmpdir(), 'sono-portada-' + id + '.' + ext);
  await fsp.writeFile(tmp, buf);
  procesar(t, tmp, formato, dirFotos);
  return id;
}

function estado(id) {
  const t = trabajos.get(id);
  if (!t) return null;
  const { creado, ...resto } = t;
  return resto;
}

module.exports = { empezar, estado, hayFfmpeg };
