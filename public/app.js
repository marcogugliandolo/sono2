/* SOÑO · lógica de la web y del panel */
(function () {
  'use strict';

  /* Logo: copia el dibujo dentro de cada <svg class="logo"> para que el café de la Ñ
     se pueda animar en todos los navegadores (dentro de <use> algunos no lo animan). */
  (function () {
    var simbolo = document.getElementById('logo-sono');
    if (!simbolo) return;
    document.querySelectorAll('svg.logo > use').forEach(function (u) {
      var svg = u.parentNode;
      svg.setAttribute('viewBox', simbolo.getAttribute('viewBox'));
      Array.prototype.forEach.call(simbolo.childNodes, function (n) { svg.appendChild(n.cloneNode(true)); });
      svg.removeChild(u);
    });
  })();

  /* ---------- Idioma ----------
     La web va en castellano, gallego (/gl) o inglés (/en). En gallego e inglés, idiomas.js traduce
     lo que se pinta aquí; t() sirve para las frases que llevan datos dentro («Mesa para {n}»).
     El panel de administración va siempre en castellano. */
  var I18N = window.sonoIdioma || null;
  var IDIOMA = I18N ? I18N.idioma : 'es';
  function t(plantilla, valores) {
    if (I18N) return I18N.t(plantilla, valores);
    return String(plantilla).replace(/\{(\w+)\}/g, function (x, k) { return valores && Object.prototype.hasOwnProperty.call(valores, k) ? valores[k] : x; });
  }
  function tr(s) { return I18N ? I18N.traducir(s) : s; }       // un dato suelto: un día, un alérgeno…
  function formatoFecha(o) { return I18N ? I18N.fecha(o) : new Intl.DateTimeFormat('es-ES', o); }
  function ruta(r) { return I18N ? I18N.ruta(r) : r; }          // /carta → /gl/carta
  function recordarIdioma(cual) {
    document.cookie = 'sono2_idioma=' + cual + '; Path=/; Max-Age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
  }
  /* Selector del menú: se recuerda la elección y se sigue en la misma parte de la página */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-idioma]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    recordarIdioma(a.getAttribute('data-idioma'));
    location.href = a.getAttribute('href') + (location.hash && location.hash !== '#panel' ? location.hash : '');
  });
  /* El desplegable del idioma (cabecera) se cierra al tocar fuera o con Escape */
  document.addEventListener('click', function (e) {
    document.querySelectorAll('details.idioma[open]').forEach(function (d) { if (!d.contains(e.target)) d.removeAttribute('open'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('details.idioma[open]').forEach(function (d) { d.removeAttribute('open'); d.querySelector('summary').focus(); });
  });

  /* ---------- Constantes ---------- */
  /* Dibujos que se pueden elegir para cada grupo de la carta */
  var ICONOS = [
    { id: 'taza', nombre: 'Taza' }, { id: 'vaso', nombre: 'Vaso' }, { id: 'vaso-alto', nombre: 'Vaso alto' },
    { id: 'coldbrew', nombre: 'Café frío' }, { id: 'cruasan', nombre: 'Cruasán' }, { id: 'tostada', nombre: 'Tostada' },
    { id: 'bol', nombre: 'Bol' }, { id: 'bizcocho', nombre: 'Bizcocho' }, { id: 'filtro', nombre: 'Filtro' },
    { id: 'prensa', nombre: 'Prensa francesa' }, { id: 'chemex', nombre: 'Chemex' }, { id: 'llevar', nombre: 'Para llevar' }
  ];
  var MAX_GRUPOS = 12;
  /* Zonas del local para reservar */
  var TIPOS_ZONA = [
    { id: 'mesas', nombre: 'Interior (mesas)' }, { id: 'terraza', nombre: 'Terraza (fuera)' },
    { id: 'lectura', nombre: 'Zona de lectura' }, { id: 'barra', nombre: 'Barra' }
  ];
  var ZONAS_INICIALES = [
    { id: 'interior', nombre: 'Interior', tipo: 'mesas', activa: true },
    { id: 'lectura', nombre: 'Zona de lectura', tipo: 'lectura', activa: true },
    { id: 'terraza', nombre: 'Terraza', tipo: 'terraza', activa: true }
  ];
  var MAX_ZONAS = 6;
  var DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  var PIES_GALERIA = ['El local', 'La barra', 'Latte art', 'Desayunos', 'Buenos ratos'];
  var CLAVE_DE = { carta: 'carta', fotos: 'galeria', horarios: 'horario', datos: 'datos', textos: 'textos', idiomas: 'traducciones' };
  /* La pestaña Carta guarda también «Lo mejor del mes», que va arriba de la carta */
  var CLAVES_PESTANA = { carta: ['carta', 'mes'] };
  var RE_PRECIO = /^\d{1,3}([.,]\d{1,2})?$/;
  var RE_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
  var RE_NIF = /^([0-9]{8}[A-Z]|[XYZ][0-9]{7}[A-Z]|[ABCDEFGHJNPQRSUVW][0-9]{7}[0-9A-J])$/;
  var ALERGENOS = [
    { id: 'gluten', nombre: 'Gluten' },
    { id: 'crustaceos', nombre: 'Crustáceos' },
    { id: 'huevos', nombre: 'Huevos' },
    { id: 'pescado', nombre: 'Pescado' },
    { id: 'cacahuetes', nombre: 'Cacahuetes' },
    { id: 'soja', nombre: 'Soja' },
    { id: 'lacteos', nombre: 'Lácteos' },
    { id: 'frutos', nombre: 'Frutos de cáscara' },
    { id: 'apio', nombre: 'Apio' },
    { id: 'mostaza', nombre: 'Mostaza' },
    { id: 'sesamo', nombre: 'Sésamo' },
    { id: 'sulfitos', nombre: 'Sulfitos' },
    { id: 'altramuces', nombre: 'Altramuces' },
    { id: 'moluscos', nombre: 'Moluscos' }
  ];

  /* ---------- Estado ---------- */
  var estado = { carta: null, galeria: null, horario: null, datos: null };
  var cargado = false;
  var sinDatos = false;

  /* ---------- Utilidades ---------- */
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined && txt !== null) e.textContent = txt;
    return e;
  }
  function svgUso(simbolo) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 100 100');
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(ns, 'use');
    u.setAttribute('href', '#i-' + simbolo);
    s.appendChild(u);
    return s;
  }
  function urlFoto(id) { return '/fotos/' + id; }
  function esVideo(id) { return /\.(mp4|webm|mov)$/.test(String(id || '')); }
  var sinMovimiento = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* Foto, GIF o vídeo corto de un producto. Los vídeos van sin sonido y en bucle, como un GIF */
  function crearMedio(id, alt) {
    if (esVideo(id)) {
      var v = el('video');
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.autoplay = !sinMovimiento;
      v.preload = sinMovimiento ? 'metadata' : 'auto';
      v.src = urlFoto(id);
      if (alt) v.setAttribute('aria-label', alt); else v.setAttribute('aria-hidden', 'true');
      return v;
    }
    var img = el('img');
    img.src = urlFoto(id);
    img.alt = alt || '';
    return img;
  }
  function pendiente(t) { return el('span', 'pendiente', t || 'Por confirmar'); }
  function clonar(o) { return JSON.parse(JSON.stringify(o)); }
  function texto(v) { return typeof v === 'string' ? v.trim() : ''; }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function precioBonito(p) {
    var t = texto(p).replace('.', ',');
    if (!t) return '';
    if (t.indexOf(',') === -1) t += ',00';
    else if (t.split(',')[1].length === 1) t += '0';
    return t + '\u00a0€';
  }
  function precioNum(p) { return Number(texto(p).replace(',', '.')) || 0; }
  function euros(n) { return n.toFixed(2).replace('.', ',') + '\u00a0€'; }
  function svgAlergeno(id) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(ns, 'use');
    u.setAttribute('href', '#al-' + id);
    s.appendChild(u);
    return s;
  }
  function categorias() {
    return (estado.carta && Array.isArray(estado.carta.categorias)) ? estado.carta.categorias : [];
  }
  function nombreGrupo(lista, id) {
    var g = lista.filter(function (c) { return c.id === id; })[0];
    return g ? g.nombre : '';
  }
  /* Productos en el orden en que salen en la carta (grupo a grupo) */
  function productos() {
    var todos = (estado.carta && Array.isArray(estado.carta.productos)) ? estado.carta.productos : [];
    var orden = [];
    categorias().forEach(function (c) {
      todos.forEach(function (p) { if (p.cat === c.id) orden.push(p); });
    });
    return orden;
  }

  /* Llamadas al servidor */
  function api(metodo, ruta, datos, opciones) {
    var cabeceras = { 'X-Requested-With': 'sono' };
    var cuerpo;
    if (opciones && opciones.binario) {
      cabeceras['Content-Type'] = datos.type || 'application/octet-stream';
      cuerpo = datos;
    } else if (datos !== undefined) {
      cabeceras['Content-Type'] = 'application/json';
      cuerpo = JSON.stringify(datos);
    }
    return fetch(ruta, { method: metodo, headers: cabeceras, body: cuerpo, credentials: 'same-origin' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) {
            var e = new Error(j.error || 'No se ha podido completar. Inténtalo de nuevo.');
            e.status = r.status;
            throw e;
          }
          return j;
        });
      }, function () {
        var e = new Error('No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.');
        e.status = 0;
        throw e;
      });
  }

  /* ---------- Textos y menú editables (pestaña «Textos» del panel) ----------
     El servidor ya manda la página con los textos puestos; aquí se vuelven a poner al guardar en el panel. */
  var MENU_INICIAL = [
    { id: 'nosotros', texto: 'Nosotros' }, { id: 'carta', texto: 'Carta' }, { id: 'llevar', texto: 'Para llevar' },
    { id: 'club', texto: 'Club' }, { id: 'galeria', texto: 'Galería' }, { id: 'resenas', texto: 'Reseñas' }, { id: 'contacto', texto: 'Visítanos' }
  ];
  function escaparHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function textoWeb(clave) {
    var cambiados = estado.textos && estado.textos.textos;
    return (cambiados && cambiados[clave]) || (estado.textosBase && estado.textosBase[clave]) || '';
  }
  /* {premio} y {sellos} solo se cambian en los textos del club (salen de Ajustes) */
  function htmlTexto(clave, valor) {
    var c = ajustesClub();
    var h = escaparHtml(valor).replace(/\n/g, '<br>');
    if (clave === 'club.texto') h = h.replace('{premio}', '<strong id="club-premio">' + escaparHtml(c.premio) + '</strong>');
    if (clave === 'club.p3') h = h.replace('{sellos}', '<span id="club-n">' + escaparHtml(String(c.sellos)) + '</span>');
    return h;
  }
  function menuActual() {
    var m = estado.textos && estado.textos.menu;
    return Array.isArray(m) && m.length ? m : MENU_INICIAL;
  }
  function nombreMenu(id) {
    var m = menuActual().filter(function (x) { return x.id === id; })[0];
    return (m && m.texto) || '';
  }
  /* Enlace del club: con la sesión de socio, en la cabecera y en el menú del móvil sale la Ñ del logo
     resaltada (abre su tarjeta); en el pie, el nombre del menú */
  function pintarEnlaceClub(a) {
    var conIcono = !!socio && !a.closest('.pie');
    a.classList.toggle('enlace-socio', conIcono);
    if (conIcono) {
      // En el menú plegado del móvil, la Ñ va con el nombre («Club»); en el menú entero, sola
      var conNombre = !!a.closest('.menu-movil__nav');
      a.textContent = '';
      var c = el('span', 'enlace-socio__ene');
      c.setAttribute('aria-hidden', 'true');
      c.appendChild(svgUso('ene'));
      a.appendChild(c);
      if (conNombre) a.appendChild(el('span', 'enlace-socio__nombre', nombreMenu('club')));
      a.setAttribute('aria-label', conNombre ? t('{club}: mi tarjeta', { club: nombreMenu('club') }) : 'Mi tarjeta del club');
      a.title = 'Mi tarjeta del club';
    } else {
      a.textContent = nombreMenu('club');
      a.removeAttribute('aria-label');
      a.removeAttribute('title');
    }
  }
  function aplicarMenu() {
    var orden = menuActual().map(function (m) { return m.id; });
    document.querySelectorAll('[data-menu-lista]').forEach(function (ul) {
      var items = Array.prototype.slice.call(ul.children).filter(function (li) { return li.hasAttribute('data-menu'); });
      items.sort(function (a, b) { return orden.indexOf(a.getAttribute('data-menu')) - orden.indexOf(b.getAttribute('data-menu')); });
      items.forEach(function (li) {
        ul.appendChild(li);
        var a = li.querySelector('a');
        var id = li.getAttribute('data-menu');
        if (!a) return;
        if (id === 'club') pintarEnlaceClub(a); else a.textContent = nombreMenu(id);
      });
    });
  }
  function aplicarTextos() {
    if (!estado.textosBase) return;
    var d = estado.datos || {};
    document.querySelectorAll('[data-texto]').forEach(function (n) {
      var clave = n.getAttribute('data-texto');
      var valor = clave === 'llevar.texto' && d.domicilio === false ? textoWeb('llevar.textoRecoger') : textoWeb(clave);
      if (!valor) return;
      var html = htmlTexto(clave, valor);
      if (n.innerHTML !== html) n.innerHTML = html;
    });
    aplicarMenu();
  }

  var mostrarAsistenteGlobal = function () {};
  var ajustarMenu = function () {};   // pliega el menú de la cabecera si no cabe (ver «Menú del móvil»)
  function pintarTodo() {
    aplicarTextos();
    pintarCarta();
    pintarMes();
    pintarGaleria();
    pintarHorario();
    pintarDatos();
    pintarLineas();
    pintarRecogida();
    ajustarMenu();
  }

  /* ---------- Ventanas emergentes ---------- */
  var raiz = document.documentElement;
  function abrir(dialogo) {
    document.querySelectorAll('dialog[open]').forEach(function (d) { if (d !== dialogo) d.close(); });
    if (!dialogo.open) {
      if (typeof dialogo.showModal === 'function') dialogo.showModal();
      else dialogo.setAttribute('open', '');
    }
    raiz.classList.add('modal-abierto');
  }
  function cerrar(dialogo) {
    if (typeof dialogo.close === 'function') dialogo.close();
    else dialogo.removeAttribute('open');
  }
  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('close', function () {
      if (!document.querySelector('dialog[open]')) raiz.classList.remove('modal-abierto');
    });
    d.addEventListener('click', function (e) { if (e.target === d) cerrar(d); });
    d.querySelectorAll('[data-cerrar]').forEach(function (b) {
      b.addEventListener('click', function () { cerrar(d); });
    });
  });

  var modalReserva = $('modal-reserva');
  var modalProducto = $('modal-producto');
  var modalLogin = $('modal-login');
  var modalAdmin = $('modal-admin');

  document.querySelectorAll('[data-abrir-reserva]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); abrir(modalReserva); });
  });

  /* ---------- La carta en su propia página (/carta) ---------- */
  var enPaginaCarta = /^\/((gl|en)\/)?carta\/?$/.test(location.pathname);
  if (enPaginaCarta) {
    document.documentElement.classList.add('modo-carta');
    document.title = 'Carta · SOÑO';
    // Los enlaces a secciones de la portada llevan a la portada
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var destino = id && document.getElementById(id);
      if (destino && destino.closest('main') && id !== 'carta' && id !== 'llevar' && id !== 'contenido') a.setAttribute('href', ruta('/#' + id));
    });
  }
  function cartaAparte() { return !!(estado.datos && estado.datos.cartaAparte); }
  function aplicarCartaAparte() {
    var fuera = cartaAparte() && !enPaginaCarta;
    document.documentElement.classList.toggle('carta-aparte', fuera);
    document.querySelectorAll('[data-enlace-carta]').forEach(function (a) { a.setAttribute('href', fuera ? ruta('/carta') : '#carta'); });
  }

  /* ---------- Carta pública ---------- */
  /* Arriba, 4 favoritos en tarjetas; debajo, una caja por grupo con sus precios.
     Favoritos: primero los productos con la etiqueta «Favorito»; el resto se completa con uno
     de cada grupo (antes los que tienen foto). */
  var MAX_FAVORITOS = 4;
  function favoritos(lista) {
    // Lo que ya sale en «Lo mejor del mes», justo encima, no se repite aquí
    var delMes = cargado && mesActivo() ? destacadosMes().filter(function (d) { return d.producto; }).map(function (d) { return d.producto.id; }) : [];
    lista = lista.filter(function (p) { return delMes.indexOf(p.id) === -1; });
    var marcados = lista.filter(function (p) {
      // En gallego e inglés las etiquetas llegan traducidas: se mira la original
      return (Array.isArray(p.etiquetasOrig) ? p.etiquetasOrig : Array.isArray(p.etiquetas) ? p.etiquetas : []).some(function (x) { return /^favorit/i.test(texto(x)); });
    });
    var porGrupo = categorias().map(function (c) { return lista.filter(function (p) { return p.cat === c.id; }); });
    var ronda = [];
    for (var r = 0; r < 50; r++) {
      var alguno = false;
      porGrupo.forEach(function (g) { if (g[r]) { ronda.push(g[r]); alguno = true; } });
      if (!alguno) break;
    }
    var conFoto = ronda.filter(function (p) { return p.foto; });
    var sinFoto = ronda.filter(function (p) { return !p.foto; });
    // Primero los marcados; si son menos de 4, se completan con el resto
    var resto = conFoto.concat(sinFoto).filter(function (p) { return marcados.indexOf(p) === -1; });
    return marcados.concat(resto).slice(0, MAX_FAVORITOS);
  }
  function abrirProducto(i) { mostrarProducto(i); abrir(modalProducto); }
  function etiquetaProducto(p) { return t('{nombre}, {precio}. Ver detalles', { nombre: p.nombre || t('Producto'), precio: precioBonito(p.precio) }); }
  function animarLista(nodo) {
    nodo.classList.remove('entra');
    void nodo.offsetWidth;
    nodo.classList.add('entra');
  }

  function pintarCarta() {
    var lista = productos();
    var cont = $('carta-grupos');
    var favs = $('carta-favoritos');
    cont.innerHTML = '';
    favs.innerHTML = '';
    if (!cargado) { cont.appendChild(el('p', 'estado-vacio', 'Cargando la carta…')); return; }
    if (sinDatos) { cont.appendChild(el('p', 'estado-vacio', 'No se ha podido cargar la carta. Recarga la página en unos segundos.')); return; }
    var grupos = categorias();
    if (!grupos.length) { cont.appendChild(el('p', 'estado-vacio', 'Muy pronto podrás ver aquí nuestra carta.')); return; }

    favoritos(lista).forEach(function (p, n) {
      var i = lista.indexOf(p);
      var li = el('li');
      li.style.setProperty('--i', n);
      var b = el('button', 'plato');
      b.type = 'button';
      b.setAttribute('aria-haspopup', 'dialog');
      b.setAttribute('aria-label', etiquetaProducto(p));
      var media = el('span', 'plato__media');
      var dibujo = svgUso(p.icono || 'taza');
      if (p.foto) {
        var img = crearMedio(p.foto, '');
        if (img.tagName === 'IMG') { img.loading = 'lazy'; img.decoding = 'async'; }
        img.addEventListener('error', function () { img.replaceWith(dibujo); });
        media.appendChild(img);
      } else {
        media.appendChild(dibujo);
      }
      b.appendChild(media);
      var info = el('span', 'plato__info');
      info.appendChild(el('span', 'plato__nombre', p.nombre || 'Producto'));
      info.appendChild(el('span', 'plato__precio', precioBonito(p.precio)));
      b.appendChild(info);
      b.addEventListener('click', function () { abrirProducto(i); });
      li.appendChild(b);
      favs.appendChild(li);
    });

    grupos.forEach(function (cat, n) {
      var caja = el('article', 'caja');
      caja.style.setProperty('--i', n);
      var ico = svgUso(cat.icono || 'taza');
      ico.setAttribute('class', 'caja__icono');
      caja.appendChild(ico);
      caja.appendChild(el('h3', null, cat.nombre));
      if (cat.desc) caja.appendChild(el('p', 'caja__desc', cat.desc));
      var ul = el('ul', 'caja__lista');
      ul.setAttribute('data-categoria', cat.id);
      var items = [];
      lista.forEach(function (p, i) { if (p.cat === cat.id) items.push(i); });
      if (!items.length) ul.appendChild(el('li', 'estado-vacio', 'Pronto habrá productos en esta sección.'));
      items.forEach(function (i) {
        var p = lista[i];
        var li = el('li');
        var b = el('button', 'fila-plato');
        b.type = 'button';
        b.setAttribute('aria-haspopup', 'dialog');
        b.setAttribute('aria-label', etiquetaProducto(p));
        b.appendChild(el('span', 'fila-plato__nombre', p.nombre || 'Producto'));
        b.appendChild(el('span', 'fila-plato__precio', precioBonito(p.precio)));
        var mas = el('span', 'fila-plato__mas', '+'); mas.setAttribute('aria-hidden', 'true'); b.appendChild(mas);
        b.addEventListener('click', function () { abrirProducto(i); });
        li.appendChild(b);
        ul.appendChild(li);
      });
      caja.appendChild(ul);
      cont.appendChild(caja);
    });
  }

  var actual = 0;
  var visual = $('producto-visual');
  var dibujo = $('producto-dibujo');
  var icono = $('producto-icono');
  var imgProducto = $('producto-img');
  var videoProducto = $('producto-video');
  imgProducto.addEventListener('error', function () {
    imgProducto.hidden = true;
    visual.classList.remove('con-foto');
  });
  videoProducto.addEventListener('error', function () {
    videoProducto.hidden = true;
    visual.classList.remove('con-foto');
  });
  modalProducto.addEventListener('close', function () { videoProducto.pause(); });
  function animarEntrada(nodo) {
    nodo.classList.remove('entra');
    void nodo.getBoundingClientRect();
    nodo.classList.add('entra');
  }
  function mostrarProducto(i) {
    var lista = productos();
    if (!lista.length) return;
    actual = (i + lista.length) % lista.length;
    var p = lista[actual];
    $('producto-categoria').textContent = nombreGrupo(categorias(), p.cat);
    $('producto-nombre').textContent = p.nombre || 'Producto';
    $('producto-precio').textContent = precioBonito(p.precio);
    $('producto-desc').textContent = p.desc || '';
    $('producto-cuenta').textContent = t('{n} de {m}', { n: actual + 1, m: lista.length });
    var ul = $('producto-etiquetas');
    ul.innerHTML = '';
    (Array.isArray(p.etiquetas) ? p.etiquetas : []).forEach(function (t) { ul.appendChild(el('li', null, t)); });
    var ulAl = $('producto-alergenos');
    ulAl.innerHTML = '';
    var lista_al = Array.isArray(p.alergenos) ? p.alergenos : [];
    if (!lista_al.length) ulAl.appendChild(el('li', 'sin-alergenos', 'Sin alérgenos declarados'));
    ALERGENOS.forEach(function (a) {
      if (lista_al.indexOf(a.id) === -1) return;
      var li = el('li');
      li.appendChild(svgAlergeno(a.id));
      li.appendChild(el('span', null, a.nombre));
      ulAl.appendChild(li);
    });
    icono.setAttribute('href', '#i-' + (p.icono || 'taza'));
    dibujo.setAttribute('aria-label', t('Ilustración: {nombre}', { nombre: p.nombre || t('producto') }));
    var video = p.foto && esVideo(p.foto);
    if (!video) { videoProducto.pause(); videoProducto.hidden = true; videoProducto.removeAttribute('src'); }
    if (p.foto && video) {
      visual.classList.add('con-foto');
      imgProducto.hidden = true;
      imgProducto.removeAttribute('src');
      videoProducto.hidden = false;
      if (videoProducto.getAttribute('src') !== urlFoto(p.foto)) videoProducto.src = urlFoto(p.foto);
      videoProducto.setAttribute('aria-label', p.nombre || '');
      if (!sinMovimiento) { var juega = videoProducto.play(); if (juega && juega.catch) juega.catch(function () {}); }
      animarEntrada(videoProducto);
    } else if (p.foto) {
      visual.classList.add('con-foto');
      imgProducto.hidden = false;
      imgProducto.src = urlFoto(p.foto);
      imgProducto.alt = p.nombre || '';
      animarEntrada(imgProducto);
    } else {
      visual.classList.remove('con-foto');
      imgProducto.hidden = true;
      imgProducto.removeAttribute('src');
      animarEntrada(dibujo);
    }
  }
  $('producto-llevar').addEventListener('click', function () {
    var p = productos()[actual];
    if (!p) return;
    agregarAlPedido(p.id);
    cerrar(modalProducto);
    var seccion = $('llevar');
    if (seccion && !seccion.hidden) seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
    avisoPedido.textContent = t('«{nombre}» añadido a tu pedido.', { nombre: p.nombre });
  });
  $('producto-anterior').addEventListener('click', function () { mostrarProducto(actual - 1); });
  $('producto-siguiente').addEventListener('click', function () { mostrarProducto(actual + 1); });
  modalProducto.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') mostrarProducto(actual - 1);
    if (e.key === 'ArrowRight') mostrarProducto(actual + 1);
  });

  /* ---------- Lo mejor del mes (arriba de la carta) ----------
     Hasta 3 destacados: un producto de la carta (con su foto, su precio y sus alérgenos) o algo
     escrito a mano. Con uno solo, la tarjeta va en grande; con dos o tres, en fila. El sello lleva
     el nombre del mes en curso, así nunca se queda viejo. */
  var fNombreMes = formatoFecha({ month: 'long' });
  function mesActivo() {
    var m = estado.datos && estado.datos.mes;
    return !(m && m.activo === false);
  }
  function productoPorId(id) {
    if (!id) return null;
    return productos().filter(function (p) { return p.id === id; })[0] || null;
  }
  function destacadosMes() {
    var items = (estado.mes && Array.isArray(estado.mes.items)) ? estado.mes.items : [];
    return items.map(function (x) {
      var p = productoPorId(x.producto);
      return {
        item: x,
        producto: p,
        nombre: p ? p.nombre : texto(x.nombre),
        precio: p ? p.precio : texto(x.precio),
        desc: texto(x.desc) || (p ? texto(p.desc) : ''),
        foto: x.foto || (p && p.foto) || null,
        icono: p ? (p.icono || 'taza') : (x.icono || 'taza'),
        etiqueta: texto(x.etiqueta) || 'Del mes'
      };
    }).filter(function (d) { return d.nombre; });
  }
  function mesVisible() { return cargado && !sinDatos && mesActivo() && destacadosMes().length > 0; }
  function selloMes(grande) {
    var s = el('span', 'sello-mes' + (grande ? ' sello-mes--grande' : ''));
    s.setAttribute('aria-hidden', 'true');
    s.appendChild(el('span', 'sello-mes__mes', fNombreMes.format(new Date())));
    s.appendChild(el('span', 'sello-mes__del', 'del mes'));
    return s;
  }
  function dibujoMes(icono) {
    var d = el('span', 'destacado__dibujo');
    d.appendChild(svgUso(icono));
    return d;
  }
  function pintarMes() {
    // Hasta tener los datos se deja como viene del servidor (así no aparece y desaparece)
    if (!cargado) return;
    var lista = sinDatos ? [] : destacadosMes();
    var visible = mesActivo() && lista.length > 0;
    document.querySelectorAll('[data-mes]').forEach(function (n) { n.hidden = !visible; });
    ajustarMenu();
    var cont = $('mes-lista');
    cont.innerHTML = '';
    if (!visible) return;
    cont.setAttribute('data-n', String(lista.length));
    var grande = lista.length === 1;
    var hayLlevar = (estado.datos || {}).paraLlevar !== false;
    lista.forEach(function (d, n) {
      var art = el('article', 'destacado' + (grande ? ' destacado--grande' : ''));
      art.style.setProperty('--i', n);
      var media = el('div', 'destacado__media' + (d.foto ? ' con-foto' : ''));
      if (d.foto) {
        var m = crearMedio(d.foto, d.nombre);
        if (m.tagName === 'IMG') { m.loading = 'lazy'; m.decoding = 'async'; }
        m.addEventListener('error', function () { m.replaceWith(dibujoMes(d.icono)); media.classList.remove('con-foto'); });
        media.appendChild(m);
      } else {
        media.appendChild(dibujoMes(d.icono));
      }
      media.appendChild(selloMes(grande));
      art.appendChild(media);
      var info = el('div', 'destacado__info');
      info.appendChild(el('p', 'meta destacado__etiqueta', d.etiqueta));
      info.appendChild(el('h3', 'destacado__nombre', d.nombre));
      if (d.desc) info.appendChild(el('p', 'destacado__desc', d.desc));
      if (d.precio) info.appendChild(el('p', 'destacado__precio', precioBonito(d.precio)));
      if (d.producto) {
        var acc = el('div', 'acciones destacado__acciones');
        var tam = grande ? ' boton--peque' : ' boton--mini';
        if (hayLlevar) {
          var pedir = el('button', 'boton boton--lleno' + tam, 'Pedir para llevar');
          pedir.type = 'button';
          pedir.addEventListener('click', function () {
            agregarAlPedido(d.producto.id);
            var seccion = $('llevar');
            if (seccion && !seccion.hidden) seccion.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: 'start' });
            avisoPedido.textContent = t('«{nombre}» añadido a tu pedido.', { nombre: d.producto.nombre });
          });
          acc.appendChild(pedir);
        }
        var ver = el('button', 'boton boton--borde' + tam, 'Ver detalles y alérgenos');
        ver.type = 'button';
        ver.setAttribute('aria-haspopup', 'dialog');
        ver.addEventListener('click', function () {
          var i = productos().indexOf(d.producto);
          if (i >= 0) abrirProducto(i);
        });
        acc.appendChild(ver);
        info.appendChild(acc);
      }
      art.appendChild(info);
      cont.appendChild(art);
    });
  }

  /* ---------- Galería pública (solo aparece cuando hay fotos) ---------- */
  function pintarGaleria() {
    var ul = $('galeria-lista');
    ul.innerHTML = '';
    var fotos = (estado.galeria && Array.isArray(estado.galeria.fotos) ? estado.galeria.fotos : [])
      .filter(function (f) { return f && f.foto; });
    document.querySelectorAll('[data-galeria]').forEach(function (n) { n.hidden = !fotos.length; });
    fotos.forEach(function (f) {
      var li = el('li');
      var fig = el('figure', 'foto');
      var img = el('img');
      img.src = urlFoto(f.foto);
      img.alt = f.pie || 'Foto de SOÑO';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', function () { li.remove(); });
      fig.appendChild(img);
      if (f.pie) fig.appendChild(el('figcaption', 'pie-foto', f.pie));
      li.appendChild(fig);
      ul.appendChild(li);
    });
  }

  /* ---------- Horario y horas de reserva ---------- */
  function pintarHorario() {
    var h = estado.horario || {};
    var dd = $('dato-horario');
    dd.innerHTML = '';
    var dias = Array.isArray(h.dias) ? h.dias.filter(function (d) { return d && texto(d.texto); }) : [];
    if (!dias.length) dd.appendChild(pendiente());
    else {
      var ul = el('ul', 'horario-lista');
      dias.forEach(function (d) {
        var li = el('li');
        li.appendChild(el('span', null, d.dia));
        li.appendChild(el('span', null, texto(d.texto)));
        ul.appendChild(li);
      });
      dd.appendChild(ul);
    }
    var elegida = seleccion('hora');
    pintarHoras('horas-manana', h.manana, 'm');
    pintarHoras('horas-tarde', h.tarde, 't');
    if (elegida) {
      var misma = formReserva.querySelector('input[name="hora"][value="' + elegida + '"]');
      if (misma) misma.checked = true;
    }
    actualizarResumen();
  }
  function pintarHoras(idCont, horas, pre) {
    var cont = $(idCont);
    cont.innerHTML = '';
    var lista = Array.isArray(horas) ? horas.filter(function (t) { return RE_HORA.test(t); }) : [];
    if (!lista.length) {
      cont.appendChild(el('p', 'estado-vacio', cargado ? 'Sin horas disponibles.' : 'Cargando horas…'));
      return;
    }
    lista.forEach(function (t) {
      var id = 'hora-' + pre + '-' + t.replace(':', '');
      var input = el('input', 'oculto');
      input.type = 'radio'; input.name = 'hora'; input.id = id; input.value = t;
      var label = el('label', 'chip chip--hora', t);
      label.htmlFor = id;
      cont.appendChild(input);
      cont.appendChild(label);
    });
  }

  /* ---------- Datos de contacto ---------- */
  function ponerDato(id, valor) {
    var dd = $(id);
    dd.innerHTML = '';
    var v = texto(valor);
    if (v) dd.textContent = v; else dd.appendChild(pendiente());
  }
  /* Redes sociales y llamada: Instagram, WhatsApp y llamar por teléfono, con sus iconos */
  function enlacesRedes(d) {
    var lista = [];
    var ig = texto(d.instagram).replace(/^@/, '');
    if (ig) lista.push({ id: 'instagram', nombre: 'Instagram', texto: '@' + ig, url: 'https://www.instagram.com/' + encodeURIComponent(ig) + '/' });
    var wa = texto(d.whatsapp).replace(/[^\d]/g, '');
    if (wa.length === 9) wa = '34' + wa;   // número español sin prefijo
    if (wa.length >= 9) lista.push({ id: 'whatsapp', nombre: 'WhatsApp', etiqueta: t('Escribir por WhatsApp a SOÑO'), texto: texto(d.whatsapp), url: 'https://wa.me/' + wa });
    // Llamar: usa el teléfono de contacto
    var tel = texto(d.telefono).replace(/[^\d+]/g, '');
    if (/^\d{9}$/.test(tel)) tel = '+34' + tel;
    if (tel.replace(/\D/g, '').length >= 9) lista.push({ id: 'llamar', nombre: t('Llamar'), etiqueta: t('Llamar a SOÑO: {tel}', { tel: texto(d.telefono) }), texto: texto(d.telefono), url: 'tel:' + tel, mismaVentana: true });
    return lista;
  }
  function enlaceRed(red) {
    var a = el('a', 'enlace-red');
    a.href = red.url;
    if (!red.mismaVentana) { a.target = '_blank'; a.rel = 'noopener'; }
    a.setAttribute('aria-label', red.etiqueta || t('{red} de SOÑO', { red: red.nombre }));
    a.title = red.nombre;
    var icono = el('span', 'icono-red icono-red--' + red.id);
    icono.setAttribute('aria-hidden', 'true');
    a.appendChild(icono);
    return a;
  }

  /* ---------- Portada: vídeo de fondo ----------
     El servidor manda la portada con su vídeo ya puesto (data-video…), así empieza a cargar
     enseguida; al guardar en el panel se vuelve a pintar con lo nuevo. En vertical (móvil)
     se usa el vídeo de móvil si lo hay. Sin vídeo sale la primera foto de la galería y, sin
     nada, el dibujo. Con «reducir movimiento» o «ahorro de datos» se queda la imagen fija. */
  var portadaSec = document.querySelector('[data-portada]');
  var portadaVideo = portadaSec && portadaSec.querySelector('[data-portada-video]');
  var portadaFoto = portadaSec && portadaSec.querySelector('[data-portada-foto]');
  var mqVertical = window.matchMedia ? window.matchMedia('(max-aspect-ratio: 4/5)') : { matches: false };
  var mqQuieto = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var portadaVisible = true;
  function rutaFoto(id) { return id ? '/fotos/' + id : ''; }
  function aplicarPortada() {
    if (!portadaSec || !estado.datos) return;
    var p = estado.datos.portada || {};
    var fotos = (estado.galeria && Array.isArray(estado.galeria.fotos) ? estado.galeria.fotos : []).filter(function (f) { return f && f.foto; });
    var ds = portadaSec.dataset;
    ds.video = rutaFoto(p.video);
    ds.poster = rutaFoto(p.poster);
    ds.videoMovil = rutaFoto(p.videoMovil);
    ds.posterMovil = rutaFoto(p.posterMovil);
    ds.foto = rutaFoto(fotos[0] && fotos[0].foto);
    pintarPortada();
  }
  function pintarPortada() {
    if (!portadaSec) return;
    var ds = portadaSec.dataset;
    var usarMovil = mqVertical.matches && ds.videoMovil;
    var video = usarMovil ? ds.videoMovil : (ds.video || ds.videoMovil || '');
    var poster = !video ? '' : (video === ds.videoMovil ? ds.posterMovil : ds.poster) || '';
    var ahorro = !!(navigator.connection && navigator.connection.saveData);
    var quieto = mqQuieto.matches || ahorro;
    // Imagen fija: el póster del vídeo si no se va a mover, o la foto de la galería si no hay vídeo
    var imagen = video ? (quieto ? poster || ds.foto || '' : '') : ds.foto || '';
    if (video || imagen) portadaSec.setAttribute('data-con-fondo', ''); else portadaSec.removeAttribute('data-con-fondo');
    if (imagen) {
      if (portadaFoto.getAttribute('src') !== imagen) portadaFoto.src = imagen;
      portadaFoto.hidden = false;
    } else {
      portadaFoto.hidden = true;
      portadaFoto.removeAttribute('src');
    }
    if (video && !imagen) {
      if (portadaVideo.getAttribute('src') !== video) {
        if (poster) portadaVideo.poster = poster; else portadaVideo.removeAttribute('poster');
        portadaVideo.src = video;
      }
      portadaVideo.hidden = false;
      if (quieto) portadaVideo.pause(); else reproducirPortada();
    } else if (portadaVideo.getAttribute('src')) {
      portadaVideo.pause();
      portadaVideo.removeAttribute('src');
      portadaVideo.load();
      portadaVideo.hidden = true;
    } else {
      portadaVideo.hidden = true;
    }
  }
  function reproducirPortada() {
    if (!portadaVideo || !portadaVisible || !portadaVideo.getAttribute('src')) return;
    portadaVideo.muted = true;
    var pr = portadaVideo.play();
    if (pr && pr.catch) pr.catch(function () { /* el navegador no deja: se queda el póster */ });
  }
  if (portadaSec) {
    var alCambiarMedida = function () { pintarPortada(); };
    [mqVertical, mqQuieto].forEach(function (mq) {
      if (mq.addEventListener) mq.addEventListener('change', alCambiarMedida);
      else if (mq.addListener) mq.addListener(alCambiarMedida);
    });
    // Fuera de la pantalla el vídeo se para (menos batería y datos)
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        portadaVisible = e[0].isIntersecting;
        if (portadaVisible && !mqQuieto.matches) reproducirPortada(); else portadaVideo.pause();
      }).observe(portadaSec);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !mqQuieto.matches) reproducirPortada(); });
    portadaVideo.addEventListener('playing', function () { portadaSec.classList.add('con-video'); });
    pintarPortada();

    // La cabecera va encima de la portada (transparente) hasta que se baja de ella
    (function () {
      var cab = $('cabecera');
      var raiz = document.documentElement;
      var pendiente = false;
      // Sobre las otras partes oscuras (la escena del café y el club) la cabecera también se oscurece
      var oscuras = Array.prototype.slice.call(document.querySelectorAll('.escena, #club'));
      function medir() {
        pendiente = false;
        var alto = cab.offsetHeight;
        raiz.style.setProperty('--alto-cab', alto + 'px');
        var abajo = portadaSec.getBoundingClientRect().bottom;
        var sobre = abajo > alto + 1 && portadaSec.offsetHeight > 0;
        var oscura = !sobre && oscuras.some(function (s) {
          if (s.hidden || !s.offsetHeight) return false;
          var r = s.getBoundingClientRect();
          return r.top < alto * 0.5 && r.bottom > alto * 0.5;
        });
        raiz.classList.toggle('sobre-portada', sobre);
        raiz.classList.toggle('cab-oscura', oscura);
        raiz.removeAttribute('data-arriba');
      }
      function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(medir); } }
      window.addEventListener('scroll', pedir, { passive: true });
      window.addEventListener('resize', pedir);
      medir();
    })();
  }

  function pintarDatos() {
    var d = estado.datos || {};
    aplicarPortada();
    aplicarCartaAparte();
    mostrarAsistenteGlobal();
    pintarClub();
    pintarResenas();
    pintarEmpleo();
    pintarZonas();
    actualizarResumen();
    ponerDato('dato-direccion', d.direccion);
    ponerDato('dato-email', d.email);
    ponerDato('dato-telefono', d.telefono);
    var ig = texto(d.instagram).replace(/^@/, '');
    var redes = enlacesRedes(d);
    // Pie de la galería: solo Instagram, con su usuario
    document.querySelectorAll('.dato-instagram').forEach(function (n) {
      n.innerHTML = '';
      var red = redes.filter(function (x) { return x.id === 'instagram'; })[0];
      if (red) {
        var a = enlaceRed(red);
        a.appendChild(el('span', null, red.texto));
        n.appendChild(a);
      } else {
        n.appendChild(pendiente('Instagram por confirmar'));
      }
    });
    // «Síguenos»: un icono por cada red que tenga datos en el panel
    var pie = $('redes-pie');
    if (pie) {
      pie.innerHTML = '';
      if (!redes.length) pie.appendChild(pendiente('Redes por confirmar'));
      redes.forEach(function (red) { pie.appendChild(enlaceRed(red)); });
    }
    $('pegatina').hidden = d.abrimosPronto === false;
    var hayLlevar = d.paraLlevar !== false;
    var hayDomicilio = d.domicilio !== false;
    document.querySelectorAll('[data-llevar]').forEach(function (n) { n.hidden = !hayLlevar; });
    document.querySelectorAll('[data-domicilio]').forEach(function (n) { n.hidden = !hayDomicilio; });
    if (!hayDomicilio && $('tipo-domicilio').checked) { $('tipo-recoger').checked = true; }
    $('llevar-intro').innerHTML = htmlTexto('llevar.texto', hayDomicilio
      ? textoWeb('llevar.texto') || 'Haz tu pedido aquí y pásate a recogerlo, o te lo llevamos a casa.'
      : textoWeb('llevar.textoRecoger') || 'Haz tu pedido aquí y pásate a recogerlo cuando esté listo.');
    actualizarTipo();
  }

  /* ---------- Reservas ---------- */
  var formReserva = $('form-reserva');
  var diasEl = $('dias');
  var personasEl = $('personas');
  var menos = $('menos');
  var mas = $('mas');
  var resumen = $('resumen');
  var avisoReserva = $('aviso-reserva');
  var confirmacion = $('confirmacion');
  var detalle = $('confirmacion-detalle');
  var otra = $('otra-reserva');
  var botonReservar = formReserva.querySelector('button[type="submit"]');

  var MIN = 1, MAX = 8, personas = 2;
  var dias = [];
  var fechas = [];

  function sinPunto(s) { return s.replace('.', ''); }
  var fCorto = formatoFecha({ weekday: 'short' });
  var fMes = formatoFecha({ month: 'short' });
  var fLargo = formatoFecha({ weekday: 'long', day: 'numeric', month: 'long' });

  var hoy = new Date();
  hoy.setHours(12, 0, 0, 0);
  for (var i = 0; i < 7; i++) {
    var d = new Date(hoy);
    d.setDate(hoy.getDate() + i);
    var arriba = i === 0 ? t('hoy') : i === 1 ? t('mañana') : sinPunto(fCorto.format(d));
    var largo = fLargo.format(d).replace(',', '');
    dias.push(i === 0 ? t('hoy, {fecha}', { fecha: largo }) : i === 1 ? t('mañana, {fecha}', { fecha: largo }) : largo);
    fechas.push(d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()));

    var input = el('input', 'oculto');
    input.type = 'radio';
    input.name = 'dia';
    input.id = 'dia-' + i;
    input.value = String(i);
    if (i === 0) { input.defaultChecked = true; input.checked = true; }

    var label = el('label', 'chip chip--dia');
    label.htmlFor = input.id;
    label.appendChild(el('span', 'arriba', arriba));
    label.appendChild(el('span', 'numero', String(d.getDate())));
    label.appendChild(el('span', 'abajo', sinPunto(fMes.format(d))));

    diasEl.appendChild(input);
    diasEl.appendChild(label);
  }

  function zonasActivas() {
    var d = estado.datos || {};
    return (Array.isArray(d.zonas) ? d.zonas : ZONAS_INICIALES).filter(function (z) { return z.activa !== false; });
  }
  function nombreZona(id) {
    var z = zonasActivas().filter(function (x) { return x.id === id; })[0];
    return z ? z.nombre : '';
  }
  /* Mini plano: las zonas de dentro van en el local; la terraza, fuera */
  function pintarZonas() {
    var cont = $('plano-zonas');
    var elegida = seleccion('zona') || '';
    var zonas = zonasActivas();
    $('campo-zona').hidden = !zonas.length;
    cont.innerHTML = '';
    if (!zonas.length) return;
    function opcion(z, cls) {
      var id = 'zona-' + (z ? z.id : 'cualquiera');
      var input = el('input', 'oculto');
      input.type = 'radio';
      input.name = 'zona';
      input.id = id;
      input.value = z ? z.id : '';
      input.checked = (z ? z.id : '') === elegida;
      input.defaultChecked = !z;
      var label = el('label', cls);
      label.htmlFor = id;
      if (z) {
        var dib = svgUso('zona-' + z.tipo);
        dib.setAttribute('viewBox', '0 0 120 60');
        label.appendChild(dib);
      }
      label.appendChild(el('span', null, z ? z.nombre : 'Donde haya sitio'));
      return [input, label];
    }
    var cualquiera = el('div', 'plano__cualquiera');
    opcion(null, 'chip chip--zona').forEach(function (n) { cualquiera.appendChild(n); });
    cont.appendChild(cualquiera);
    var dentro = zonas.filter(function (z) { return z.tipo !== 'terraza'; });
    var fuera = zonas.filter(function (z) { return z.tipo === 'terraza'; });
    if (dentro.length) {
      var local = el('div', 'plano__local');
      dentro.forEach(function (z) { opcion(z, 'zona').forEach(function (n) { local.appendChild(n); }); });
      cont.appendChild(local);
      cont.appendChild(el('p', 'plano__entrada', '↑ Entrada'));
    }
    if (fuera.length) {
      var ext = el('div', 'plano__fuera');
      fuera.forEach(function (z) { opcion(z, 'zona').forEach(function (n) { ext.appendChild(n); }); });
      cont.appendChild(ext);
    }
    if (!formReserva.querySelector('input[name="zona"]:checked')) $('zona-cualquiera').checked = true;
  }

  function seleccion(nombre) {
    var e = formReserva.querySelector('input[name="' + nombre + '"]:checked');
    return e ? e.value : null;
  }
  function textoPersonas(n) { return n === 1 ? t('1 persona') : t('{n} personas', { n: n }); }

  function actualizarResumen() {
    personasEl.textContent = personas;
    menos.disabled = personas <= MIN;
    mas.disabled = personas >= MAX;
    var dia = seleccion('dia');
    var hora = seleccion('hora');
    var partes = [t('Mesa para {n}', { n: personas })];
    partes.push(dia !== null ? dias[+dia] : t('elige día'));
    partes.push(hora ? t('a las {hora}', { hora: hora }) : t('elige hora'));
    var zona = seleccion('zona');
    if (zona) partes.push(nombreZona(zona));
    resumen.textContent = partes.join(' · ');
  }

  menos.addEventListener('click', function () { if (personas > MIN) { personas--; actualizarResumen(); } });
  mas.addEventListener('click', function () { if (personas < MAX) { personas++; actualizarResumen(); } });
  formReserva.addEventListener('change', function () { avisoReserva.textContent = ''; actualizarResumen(); });

  formReserva.addEventListener('submit', function (e) {
    e.preventDefault();
    var dia = seleccion('dia');
    var hora = seleccion('hora');
    var nombre = formReserva.nombre.value.trim();
    var telefono = formReserva.telefono.value.trim();
    if (dia === null) { avisoReserva.textContent = 'Elige un día para la reserva.'; return; }
    if (!hora) { avisoReserva.textContent = 'Elige una hora para la reserva.'; return; }
    if (!nombre) { avisoReserva.textContent = 'Escribe tu nombre para guardar la mesa.'; formReserva.nombre.focus(); return; }
    if (telefono.replace(/[^\d]/g, '').length < 9) { avisoReserva.textContent = 'Revisa el teléfono: necesitamos al menos 9 cifras para avisarte.'; formReserva.telefono.focus(); return; }

    botonReservar.disabled = true;
    avisoReserva.textContent = 'Enviando la reserva…';
    api('POST', '/api/reservas', {
      fecha: fechas[+dia],
      hora: hora,
      personas: personas,
      zona: seleccion('zona') || '',
      nombre: nombre,
      telefono: telefono,
      notas: formReserva.notas.value,
      web: formReserva.web.value
    }).then(function () {
      avisoReserva.textContent = '';
      var zonaElegida = nombreZona(seleccion('zona') || '');
      detalle.textContent = zonaElegida
        ? t('Mesa para {personas}, {dia} a las {hora}, zona {zona}, a nombre de {nombre}.', { personas: textoPersonas(personas), dia: dias[+dia], hora: hora, zona: zonaElegida, nombre: nombre })
        : t('Mesa para {personas}, {dia} a las {hora}, a nombre de {nombre}.', { personas: textoPersonas(personas), dia: dias[+dia], hora: hora, nombre: nombre });
      formReserva.hidden = true;
      confirmacion.hidden = false;
      modalReserva.scrollTop = 0;
    }).catch(function (err) {
      avisoReserva.textContent = err.message;
    }).then(function () {
      botonReservar.disabled = false;
    });
  });

  function reiniciarReserva() {
    formReserva.reset();
    personas = 2;
    avisoReserva.textContent = '';
    confirmacion.hidden = true;
    formReserva.hidden = false;
    actualizarResumen();
  }
  otra.addEventListener('click', reiniciarReserva);
  modalReserva.addEventListener('close', function () {
    if (!confirmacion.hidden) reiniciarReserva();
  });

  /* ---------- Pedidos para llevar ---------- */
  var formPedido = $('form-pedido');
  var lineasEl = $('pedido-lineas');
  var totalPedido = $('pedido-total');
  var avisoPedido = $('aviso-pedido');
  var confPedido = $('confirmacion-pedido');
  var botonPedido = formPedido.querySelector('button[type="submit"]');
  var lineas = [{ id: '', cantidad: 1 }];

  function opcionesProductos(sel, elegido) {
    sel.innerHTML = '';
    var vacio = el('option', null, 'Elige un producto');
    vacio.value = '';
    sel.appendChild(vacio);
    categorias().forEach(function (cat) {
      var grupo = document.createElement('optgroup');
      grupo.label = cat.nombre;
      productos().forEach(function (p) {
        if (p.cat !== cat.id) return;
        var o = el('option', null, p.nombre + ' · ' + precioBonito(p.precio));
        o.value = p.id;
        if (p.id === elegido) o.selected = true;
        grupo.appendChild(o);
      });
      if (grupo.children.length) sel.appendChild(grupo);
    });
  }
  function pintarLineas() {
    lineasEl.innerHTML = '';
    if (!lineas.length) lineas.push({ id: '', cantidad: 1 });
    lineas.forEach(function (l, i) {
      if (l.id && !productos().some(function (p) { return p.id === l.id; })) l.id = '';
      var fila = el('div', 'linea');
      var idSel = 'pedido-producto-' + i;
      var idCant = 'pedido-cantidad-' + i;
      var lab = el('label', 'solo-lector', t('Producto {n}', { n: i + 1 })); lab.htmlFor = idSel;
      var sel = el('select'); sel.id = idSel;
      opcionesProductos(sel, l.id);
      sel.addEventListener('change', function () { l.id = sel.value; avisoPedido.textContent = ''; actualizarTotal(); });
      var labC = el('label', 'solo-lector', t('Cantidad del producto {n}', { n: i + 1 })); labC.htmlFor = idCant;
      var cant = el('select'); cant.id = idCant;
      for (var n = 1; n <= 10; n++) { var o = el('option', null, '× ' + n); o.value = String(n); cant.appendChild(o); }
      cant.value = String(l.cantidad);
      cant.addEventListener('change', function () { l.cantidad = Number(cant.value); actualizarTotal(); });
      var quitar = el('button', 'linea__quitar', '×');
      quitar.type = 'button';
      quitar.setAttribute('aria-label', t('Quitar el producto {n}', { n: i + 1 }));
      quitar.hidden = lineas.length === 1 && !l.id;
      quitar.addEventListener('click', function () { lineas.splice(i, 1); pintarLineas(); });
      fila.appendChild(lab); fila.appendChild(sel); fila.appendChild(labC); fila.appendChild(cant); fila.appendChild(quitar);
      lineasEl.appendChild(fila);
    });
    actualizarTotal();
  }
  function actualizarTotal() {
    var total = 0, unidades = 0;
    lineas.forEach(function (l) {
      var p = productos().filter(function (x) { return x.id === l.id; })[0];
      if (p) { total += precioNum(p.precio) * l.cantidad; unidades += l.cantidad; }
    });
    totalPedido.textContent = unidades
      ? euros(total) + ' · ' + (unidades === 1 ? t('1 producto') : t('{n} productos', { n: unidades }))
      : t('Elige al menos un producto');
  }
  function agregarAlPedido(id) {
    var existente = lineas.filter(function (l) { return l.id === id; })[0];
    if (existente) existente.cantidad = Math.min(10, existente.cantidad + 1);
    else {
      var libre = lineas.filter(function (l) { return !l.id; })[0];
      if (libre) libre.id = id; else lineas.push({ id: id, cantidad: 1 });
    }
    confPedido.hidden = true;
    formPedido.hidden = false;
    pintarLineas();
  }
  function actualizarTipo() {
    var domicilio = $('tipo-domicilio').checked;
    $('campo-direccion').hidden = !domicilio;
    $('campo-recogida').hidden = domicilio;
  }

  /* Día y hora de recogida: las horas del horario (mañana y tarde), de hoy a pasado mañana */
  var recogida = { dia: 0, hora: '' };
  var DIAS_RECOGIDA = 3;
  function minutos(t) { var x = t.split(':'); return Number(x[0]) * 60 + Number(x[1]); }
  function horasRecogida(dia) {
    var h = estado.horario || {};
    var todas = [].concat(Array.isArray(h.manana) ? h.manana : [], Array.isArray(h.tarde) ? h.tarde : [])
      .filter(function (t, i, a) { return RE_HORA.test(t) && a.indexOf(t) === i; })
      .sort();
    if (dia === 0) {
      var ahora = new Date();
      var limite = ahora.getHours() * 60 + ahora.getMinutes() + 15;   // margen para prepararlo
      todas = todas.filter(function (t) { return minutos(t) >= limite; });
    }
    return todas;
  }
  function textoDia(i) {
    if (i === 0) return t('hoy');
    if (i === 1) return t('mañana');
    return t('el {fecha}', { fecha: fLargo.format(new Date(fechas[i] + 'T12:00:00')).replace(',', '') });
  }
  function pintarRecogida() {
    var diasEl = $('recogida-dias');
    var horasEl = $('recogida-horas');
    var nota = $('recogida-nota');
    diasEl.innerHTML = '';
    horasEl.innerHTML = '';
    if (!horasRecogida(1).length) {
      // Sin horas en el horario: se acuerda por teléfono
      diasEl.hidden = true;
      horasEl.hidden = true;
      nota.hidden = false;
      nota.textContent = cargado ? 'Te llamamos para acordar la hora de recogida.' : 'Cargando horas…';
      recogida.hora = '';
      return;
    }
    diasEl.hidden = false;
    horasEl.hidden = false;
    nota.hidden = true;
    var disponibles = [];
    for (var i = 0; i < DIAS_RECOGIDA; i++) { if (horasRecogida(i).length) disponibles.push(i); }
    if (disponibles.indexOf(recogida.dia) === -1) { recogida.dia = disponibles[0]; recogida.hora = ''; }
    disponibles.forEach(function (i) {
      var d = new Date(fechas[i] + 'T12:00:00');
      var input = el('input', 'oculto');
      input.type = 'radio';
      input.name = 'recogida-dia';
      input.id = 'recogida-dia-' + i;
      input.value = String(i);
      input.checked = i === recogida.dia;
      var label = el('label', 'chip chip--dia');
      label.htmlFor = input.id;
      label.appendChild(el('span', 'arriba', i === 0 ? t('hoy') : i === 1 ? t('mañana') : sinPunto(fCorto.format(d))));
      label.appendChild(el('span', 'numero', String(d.getDate())));
      label.appendChild(el('span', 'abajo', sinPunto(fMes.format(d))));
      diasEl.appendChild(input);
      diasEl.appendChild(label);
    });
    var horas = horasRecogida(recogida.dia);
    if (horas.indexOf(recogida.hora) === -1) recogida.hora = '';
    horas.forEach(function (t) {
      var input = el('input', 'oculto');
      input.type = 'radio';
      input.name = 'recogida-hora';
      input.id = 'recogida-hora-' + t.replace(':', '');
      input.value = t;
      input.checked = t === recogida.hora;
      var label = el('label', 'chip chip--hora', t);
      label.htmlFor = input.id;
      horasEl.appendChild(input);
      horasEl.appendChild(label);
    });
  }
  formPedido.addEventListener('input', function () { if (!botonPedido.disabled) avisoPedido.textContent = ''; });
  formPedido.addEventListener('change', function (e) {
    var n = e.target && e.target.name;
    if (n === 'tipo') { avisoPedido.textContent = ''; actualizarTipo(); }
    if (n === 'recogida-dia') { recogida.dia = Number(e.target.value); recogida.hora = ''; pintarRecogida(); }
    if (n === 'recogida-hora') { recogida.hora = e.target.value; avisoPedido.textContent = ''; }
  });
  $('pedido-anadir').addEventListener('click', function () {
    lineas.push({ id: '', cantidad: 1 });
    pintarLineas();
    var ultimo = $('pedido-producto-' + (lineas.length - 1));
    if (ultimo) ultimo.focus();
  });

  formPedido.addEventListener('submit', function (e) {
    e.preventDefault();
    var tipo = $('tipo-domicilio').checked ? 'domicilio' : 'recoger';
    var nombre = formPedido.nombre.value.trim();
    var telefono = formPedido.telefono.value.trim();
    var direccion = formPedido.direccion.value.trim();
    var elegidas = lineas.filter(function (l) { return l.id; });
    if (!elegidas.length) { avisoPedido.textContent = 'Elige al menos un producto de la carta.'; return; }
    if (!nombre) { avisoPedido.textContent = 'Escribe tu nombre para el pedido.'; formPedido.nombre.focus(); return; }
    if (telefono.replace(/[^\d]/g, '').length < 9) { avisoPedido.textContent = 'Revisa el teléfono: necesitamos al menos 9 cifras para avisarte.'; formPedido.telefono.focus(); return; }
    if (tipo === 'domicilio' && direccion.length < 5) { avisoPedido.textContent = 'Escribe la dirección de entrega.'; formPedido.direccion.focus(); return; }
    var conHora = tipo === 'recoger' && horasRecogida(1).length > 0;
    if (conHora && !recogida.hora) {
      pintarRecogida();
      avisoPedido.textContent = 'Elige a qué hora pasas a recogerlo.';
      $('campo-recogida').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    var diaElegido = recogida.dia;

    botonPedido.disabled = true;
    avisoPedido.textContent = 'Enviando el pedido…';
    api('POST', '/api/pedidos', {
      tipo: tipo,
      nombre: nombre,
      telefono: telefono,
      direccion: direccion,
      lineas: elegidas.map(function (l) { return { id: l.id, cantidad: l.cantidad }; }),
      recogida: conHora ? { fecha: fechas[recogida.dia], hora: recogida.hora } : null,
      notas: formPedido.notas.value,
      web: formPedido.web.value
    }).then(function (r) {
      avisoPedido.textContent = '';
      // Los nombres, como salen en la carta (en gallego o inglés, traducidos)
      var resumenLineas = (r.lineas || []).map(function (l) { var p = productoPorId(l.id); return l.cantidad + ' × ' + (p ? p.nombre : l.nombre); }).join(', ');
      $('confirmacion-pedido-detalle').textContent = t('{lineas}. Total: {total}.', { lineas: resumenLineas, total: r.total + '\u00a0€' }) + ' ' +
        (tipo === 'domicilio' ? t('Te lo llevamos a {direccion}.', { direccion: direccion })
          : r.recogida ? t('Te esperamos en SOÑO {dia} a las {hora}.', { dia: textoDia(diaElegido), hora: r.recogida.hora })
          : t('Te esperamos en SOÑO para recogerlo.'));
      formPedido.hidden = true;
      confPedido.hidden = false;
    }).catch(function (err) {
      avisoPedido.textContent = err.message;
      pintarRecogida();   // por si la hora elegida ya ha pasado
    }).then(function () {
      botonPedido.disabled = false;
    });
  });

  $('otro-pedido').addEventListener('click', function () {
    formPedido.reset();
    lineas = [{ id: '', cantidad: 1 }];
    recogida = { dia: 0, hora: '' };
    avisoPedido.textContent = '';
    confPedido.hidden = true;
    formPedido.hidden = false;
    actualizarTipo();
    pintarLineas();
    pintarRecogida();
  });

  /* ---------- Formulario de contacto ---------- */
  var fc = $('formulario-contacto');
  var avisoContacto = $('aviso');
  var botonContacto = fc.querySelector('button[type="submit"]');
  fc.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = fc.nombre.value.trim();
    var c = fc.correo.value.trim();
    var m = fc.mensaje.value.trim();
    if (!n || !c || !m) { avisoContacto.textContent = 'Rellena nombre, email y mensaje para continuar.'; return; }
    if (c.indexOf('@') < 1) { avisoContacto.textContent = 'Revisa el email: parece que le falta algo.'; return; }
    botonContacto.disabled = true;
    avisoContacto.textContent = 'Enviando…';
    api('POST', '/api/mensajes', { nombre: n, email: c, mensaje: m, web: fc.web.value }).then(function () {
      fc.reset();
      avisoContacto.textContent = 'Mensaje enviado. Te responderemos lo antes posible.';
    }).catch(function (err) {
      avisoContacto.textContent = err.message;
    }).then(function () {
      botonContacto.disabled = false;
    });
  });

  /* ---------- Trabaja con nosotros ----------
     En «Escríbenos» se elige entre una consulta y una candidatura con currículum (PDF, Word o foto).
     El archivo va dentro del envío; las fotos se reducen antes (y las del iPhone se pasan a JPG si
     el navegador sabe). Las candidaturas llegan a «Mensajes» del panel. */
  var formEmpleo = $('formulario-empleo');
  var avisoEmpleo = $('aviso-empleo');
  var confEmpleo = $('confirmacion-empleo');
  var inputCv = $('empleo-cv');
  var zonaCv = $('empleo-cv-zona');
  var MAX_CV_MB = 5;
  var cvElegido = null;   // { blob, nombre }

  function empleoActivo() {
    var e = estado.datos && estado.datos.empleo;
    return !(e && e.activo === false);
  }
  function pesoBonito(n) {
    return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  }
  function tipoEscribenos(cual) {
    var empleo = cual === 'empleo' && empleoActivo();
    $('escribenos-consulta').checked = !empleo;
    $('escribenos-empleo').checked = empleo;
    $('escribenos-texto-consulta').hidden = empleo;
    $('escribenos-texto-empleo').hidden = !empleo;
    fc.hidden = empleo;
    formEmpleo.hidden = !empleo;
    confEmpleo.hidden = true;
  }
  document.querySelectorAll('input[name="escribenos-tipo"]').forEach(function (r) {
    r.addEventListener('change', function () { if (r.checked) tipoEscribenos(r.value); });
  });
  function irAEmpleo() {
    if (!empleoActivo()) return;
    if (enPaginaCarta) { location.href = ruta('/#trabaja'); return; }
    tipoEscribenos('empleo');
    var bloque = $('escribenos');
    bloque.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () { $('empleo-nombre').focus({ preventScroll: true }); }, sinMovimiento ? 0 : 600);
  }
  document.querySelectorAll('[data-abrir-empleo]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); irAEmpleo(); });
  });
  function pintarEmpleo() {
    if (!cargado) return;   // hasta tener los datos se deja como viene del servidor
    var activo = empleoActivo() && !sinDatos;
    document.querySelectorAll('[data-empleo]').forEach(function (n) { n.hidden = !activo; });
    if (!activo && !formEmpleo.hidden) tipoEscribenos('consulta');
  }

  function pintarCv() {
    $('empleo-cv-elegido').hidden = !cvElegido;
    zonaCv.hidden = !!cvElegido;
    if (cvElegido) {
      $('empleo-cv-nombre').textContent = cvElegido.nombre;
      $('empleo-cv-peso').textContent = pesoBonito(cvElegido.blob.size);
    }
  }
  function ponerCv(file) {
    if (!file) return;
    var nombre = file.name || 'curriculum';
    var esImagen = /^image\//.test(file.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(nombre);
    var esDoc = /\.(pdf|docx?|odt)$/i.test(nombre) || /pdf|msword|wordprocessingml|opendocument\.text/.test(file.type || '');
    if (!esImagen && !esDoc) { avisoEmpleo.textContent = 'Ese archivo no vale. Sube tu currículum en PDF (mejor), Word o una foto.'; return; }
    avisoEmpleo.textContent = esImagen ? 'Preparando la foto…' : '';
    (esImagen ? reducirImagen(file) : Promise.resolve(file)).then(function (blob) {
      avisoEmpleo.textContent = '';
      if (blob.size > MAX_CV_MB * 1048576) {
        avisoEmpleo.textContent = t('El archivo pesa {peso} y el máximo son {n} MB. Prueba a guardarlo en PDF.', { peso: pesoBonito(blob.size), n: MAX_CV_MB });
        return;
      }
      if (blob !== file && blob.type === 'image/jpeg') nombre = nombre.replace(/\.[a-z0-9]{1,5}$/i, '') + '.jpg';
      cvElegido = { blob: blob, nombre: nombre };
      pintarCv();
    });
  }
  inputCv.addEventListener('change', function () {
    var f = inputCv.files && inputCv.files[0];
    inputCv.value = '';
    ponerCv(f);
  });
  $('empleo-cv-cambiar').addEventListener('click', function () { inputCv.click(); });
  $('empleo-cv-quitar').addEventListener('click', function () {
    cvElegido = null;
    pintarCv();
    zonaCv.focus();
  });
  // Arrastrar el archivo encima (en el ordenador)
  ['dragenter', 'dragover'].forEach(function (ev) {
    zonaCv.addEventListener(ev, function (e) { e.preventDefault(); zonaCv.classList.add('arrastrando'); });
  });
  ['dragleave', 'dragend', 'drop'].forEach(function (ev) {
    zonaCv.addEventListener(ev, function () { zonaCv.classList.remove('arrastrando'); });
  });
  zonaCv.addEventListener('drop', function (e) {
    e.preventDefault();
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    ponerCv(f);
  });

  function leerBase64(blob) {
    return new Promise(function (resolve, reject) {
      if (!blob) { resolve(''); return; }
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result || '').replace(/^data:[^,]*,/, '')); };
      r.onerror = function () { reject(new Error('No se ha podido leer el archivo. Prueba a adjuntarlo otra vez.')); };
      r.readAsDataURL(blob);
    });
  }
  /* Envío con barra de progreso (un currículum puede tardar con mala cobertura) */
  function enviarConProgreso(ruta, datos, alAvanzar) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('POST', ruta);
      x.setRequestHeader('X-Requested-With', 'sono');
      x.setRequestHeader('Content-Type', 'application/json');
      x.withCredentials = true;
      x.upload.onprogress = function (e) { if (e.lengthComputable && alAvanzar) alAvanzar(e.loaded / e.total); };
      x.onload = function () {
        var j = {};
        try { j = JSON.parse(x.responseText || '{}'); } catch (e) { j = {}; }
        if (x.status >= 200 && x.status < 300) { resolve(j); return; }
        var mensaje = j.error;
        if (!mensaje && x.status === 413) mensaje = 'El archivo es demasiado grande. Prueba a guardarlo en PDF.';
        reject(new Error(mensaje || t('No se ha podido enviar (error {n}). Inténtalo de nuevo.', { n: x.status })));
      };
      x.onerror = function () { reject(new Error('No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.')); };
      x.send(JSON.stringify(datos));
    });
  }

  formEmpleo.addEventListener('input', function () { if (!formEmpleo.querySelector('button[type="submit"]').disabled) avisoEmpleo.textContent = ''; });
  formEmpleo.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = formEmpleo;
    var boton = f.querySelector('button[type="submit"]');
    var nombre = f.nombre.value.trim();
    var email = f.email.value.trim();
    var tel = f.telefono.value.trim();
    var mensaje = f.mensaje.value.trim();
    if (nombre.length < 2) { avisoEmpleo.textContent = 'Escribe tu nombre.'; f.nombre.focus(); return; }
    if (email.indexOf('@') < 1) { avisoEmpleo.textContent = 'Revisa el email: parece que le falta algo.'; f.email.focus(); return; }
    if (tel && tel.replace(/[^\d]/g, '').length < 9) { avisoEmpleo.textContent = 'Revisa el teléfono: necesita al menos 9 cifras (o déjalo vacío).'; f.telefono.focus(); return; }
    if (!cvElegido && mensaje.length < 20) { avisoEmpleo.textContent = 'Adjunta tu currículum o cuéntanos un poco de ti (al menos 20 caracteres).'; zonaCv.focus(); return; }
    if (!f.acepto.checked) { avisoEmpleo.textContent = 'Para enviarla tienes que aceptar que guardemos tu candidatura.'; f.acepto.focus(); return; }
    var conCv = !!cvElegido;
    boton.disabled = true;
    avisoEmpleo.textContent = 'Enviando tu candidatura…';
    leerBase64(cvElegido && cvElegido.blob).then(function (b64) {
      return enviarConProgreso('/api/candidaturas', {
        nombre: nombre, email: email, telefono: tel, puesto: f.puesto.value, mensaje: mensaje,
        cv: b64 ? { nombre: cvElegido.nombre, datos: b64 } : null, acepto: true, web: f.web.value
      }, function (k) { if (cvElegido) avisoEmpleo.textContent = t('Enviando tu candidatura… {n} %', { n: Math.round(k * 100) }); });
    }).then(function () {
      f.reset();
      cvElegido = null;
      pintarCv();
      avisoEmpleo.textContent = '';
      $('confirmacion-empleo-detalle').textContent = t(conCv ? 'Gracias, {nombre}. Ya tenemos tu candidatura y tu currículum.' : 'Gracias, {nombre}. Ya tenemos tu candidatura.', { nombre: nombre.split(' ')[0] });
      formEmpleo.hidden = true;
      confEmpleo.hidden = false;
      $('otra-candidatura').focus({ preventScroll: true });
    }).catch(function (err) {
      avisoEmpleo.textContent = err.message;
    }).then(function () { boton.disabled = false; });
  });
  $('otra-candidatura').addEventListener('click', function () {
    confEmpleo.hidden = true;
    formEmpleo.hidden = false;
    $('empleo-nombre').focus();
  });

  /* ---------- Club SOÑO: tarjeta de sellos ----------
     El socio entra con su email y contraseña y ve su tarjeta en una ventana:
     los sellos (la Ñ del logo), su QR para enseñarlo en la barra y los últimos movimientos.
     Mientras la tarjeta está abierta se actualiza sola, así el sello aparece al momento. */
  var socio = null;
  var modalClub = $('modal-club');
  var modalTarjeta = $('modal-tarjeta');
  var fCorta = formatoFecha({ day: '2-digit', month: '2-digit', year: 'numeric' });
  var fMesAnio = formatoFecha({ month: 'long', year: 'numeric' });

  function ajustesClub() {
    var c = (estado.datos && estado.datos.club) || {};
    return { activo: c.activo !== false, sellos: c.sellos || 10, premio: c.premio || 'un desayuno gratis' };
  }
  function codigoBonito(c) { return c ? c.slice(0, 4) + '-' + c.slice(4) : ''; }

  /* Sellos de la tarjeta: la Ñ del logo. Los puestos, rellenos y un poco girados, como un sello de goma */
  function pintarSellos(cont, puestos, necesarios, nuevoDesde) {
    cont.innerHTML = '';
    var columnas = necesarios <= 5 ? necesarios : necesarios <= 10 ? Math.ceil(necesarios / 2) : 5;
    cont.style.setProperty('--columnas', columnas);
    for (var i = 0; i < necesarios; i++) {
      var hueco = el('span', 'sello' + (i < puestos ? ' sello--puesto' : ''));
      hueco.style.setProperty('--giro', ((i * 37) % 13 - 6) + 'deg');
      if (i < puestos && nuevoDesde !== undefined && i >= nuevoDesde) hueco.classList.add('sello--nuevo');
      hueco.appendChild(svgUso('ene'));
      cont.appendChild(hueco);
    }
  }

  /* QR de la tarjeta: «SONO:» + código. Se dibuja como SVG nítido */
  function pintarQR(cont, codigo) {
    cont.innerHTML = '';
    if (typeof window.qrcode !== 'function' || !codigo) {
      cont.appendChild(el('p', 'estado-vacio', t('Enseña este código en la barra: {codigo}', { codigo: codigoBonito(codigo) })));
      return;
    }
    var qr = window.qrcode(0, 'M');
    qr.addData('SONO:' + codigo);
    qr.make();
    var n = qr.getModuleCount();
    var margen = 2;
    var d = '';
    for (var f = 0; f < n; f++) {
      for (var c = 0; c < n; c++) if (qr.isDark(f, c)) d += 'M' + (c + margen) + ' ' + (f + margen) + 'h1v1h-1z';
    }
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + (n + margen * 2) + ' ' + (n + margen * 2));
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    var fondo = document.createElementNS(ns, 'rect');
    fondo.setAttribute('width', '100%'); fondo.setAttribute('height', '100%'); fondo.setAttribute('class', 'qr__fondo');
    var puntos = document.createElementNS(ns, 'path');
    puntos.setAttribute('d', d); puntos.setAttribute('class', 'qr__puntos');
    svg.appendChild(fondo); svg.appendChild(puntos);
    cont.appendChild(svg);
  }

  function textoMovimiento(m) {
    function con(x) { return m.por ? t('{que} por {quien}', { que: x, quien: m.por }) : x; }
    if (m.tipo === 'sello') return { texto: con(m.n > 1 ? t('{n} sellos añadidos', { n: m.n }) : t('Sello añadido')), valor: '+' + m.n };
    if (m.tipo === 'quitar') return { texto: con(m.n > 1 ? t('{n} sellos corregidos', { n: m.n }) : t('Sello corregido')), valor: '−' + m.n };
    if (m.tipo === 'canje') return { texto: con(t('Desayuno gratis canjeado')), valor: t('Premio') };
    return { texto: t('Te uniste al club'), valor: '' };
  }
  function pintarMovimientos(ul, historial, vacio) {
    ul.innerHTML = '';
    if (!historial || !historial.length) { ul.appendChild(el('li', 'estado-vacio', vacio)); return; }
    historial.forEach(function (m) {
      var x = textoMovimiento(m);
      var li = el('li', 'movimiento movimiento--' + m.tipo);
      var t = el('span', 'movimiento__texto');
      t.appendChild(document.createTextNode(x.texto));
      t.appendChild(el('span', 'movimiento__fecha', ' · ' + fCorta.format(new Date(m.t))));
      li.appendChild(t);
      li.appendChild(el('span', 'movimiento__valor', x.valor));
      ul.appendChild(li);
    });
  }

  var sellosVistos = null;
  function pintarTarjeta() {
    if (!socio) return;
    var necesarios = socio.necesarios;
    var completa = socio.sellos >= necesarios;
    var puestos = Math.min(socio.sellos, necesarios);
    var premio = ajustesClub().premio || socio.premio;   // el del contenido, que llega traducido
    $('tarjeta-nombre').textContent = t('Hola, {nombre}', { nombre: socio.nombre.split(' ')[0] });
    // Si ha entrado un sello nuevo mientras está abierta, se anima
    var desde = sellosVistos !== null && socio.sellos > sellosVistos ? Math.min(sellosVistos, necesarios) : undefined;
    pintarSellos($('tarjeta-sellos'), puestos, necesarios, desde);
    sellosVistos = socio.sellos;
    $('tarjeta-sellos').setAttribute('aria-label', t('{n} de {m} sellos', { n: puestos, m: necesarios }));
    $('tarjeta-barra').style.transform = 'scaleX(' + (puestos / necesarios).toFixed(3) + ')';
    var estadoEl = $('tarjeta-estado');
    estadoEl.classList.toggle('es-premio', completa);
    var faltan = necesarios - socio.sellos;
    estadoEl.textContent = completa
      ? t('¡Tarjeta completa! Tienes {premio}. Enseña el QR al pedir.', { premio: premio })
      : faltan === 1 ? t('Te falta 1 sello para {premio}.', { premio: premio })
      : t('Llevas {n} de {m}. Te faltan {k} sellos para {premio}.', { n: socio.sellos, m: necesarios, k: faltan, premio: premio });
    pintarQR($('tarjeta-qr'), socio.codigo);
    $('tarjeta-codigo').textContent = codigoBonito(socio.codigo);
    pintarMovimientos($('tarjeta-historial'), socio.historial, 'Aún no hay movimientos.');
    var desde = fMesAnio.format(new Date(socio.desde));
    $('tarjeta-total').textContent = socio.total === 1
      ? t('1 desayuno con nosotros · socio desde {fecha}', { fecha: desde })
      : t('{n} desayunos con nosotros · socio desde {fecha}', { n: socio.total, fecha: desde });
  }

  function pintarClub() {
    var c = ajustesClub();
    document.querySelectorAll('[data-club]').forEach(function (n) { n.hidden = !c.activo; });
    if (!c.activo) {
      if (modalTarjeta.open) cerrar(modalTarjeta);
      if (modalClub.open) cerrar(modalClub);
    }
    // Si en «Textos» se quita {premio} o {sellos}, estos huecos no existen
    if ($('club-premio')) $('club-premio').textContent = c.premio;
    if ($('club-n')) $('club-n').textContent = String(c.sellos);
    pintarSellos($('club-muestra-sellos'), Math.min(4, c.sellos - 1), c.sellos);
    var pie = document.querySelector('.club__carton-pie');
    if (pie) {
      pie.firstChild.textContent = t('{n} de {m}', { n: Math.min(4, c.sellos - 1), m: c.sellos });
      pie.lastChild.textContent = t('Premio al completarla');
    }
    $('club-acciones').hidden = !!socio;
    $('club-acciones-socio').hidden = !socio;
    if (socio) {
      var faltan = socio.necesarios - socio.sellos;
      $('club-hola').textContent = faltan <= 0
        ? t('Hola, {nombre}. Tienes {premio} esperándote.', { nombre: socio.nombre.split(' ')[0], premio: c.premio || socio.premio })
        : t('Hola, {nombre}. Llevas {n} de {m} sellos.', { nombre: socio.nombre.split(' ')[0], n: socio.sellos, m: socio.necesarios });
    }
    document.querySelectorAll('[data-enlace-club]').forEach(pintarEnlaceClub);
    document.querySelectorAll('[data-socio-boton]').forEach(function (b) { b.hidden = !socio; });
    ajustarMenu();
  }

  /* Botones de Wallet: en el iPhone solo Apple, en Android solo Google y en el ordenador los dos
     (cada uno sale solo si está configurado en el servidor) */
  var walletSocio = null;
  function pintarWallet() {
    var ua = navigator.userAgent || '';
    var esIos = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var esAndroid = /Android/.test(ua);
    var apple = !!(walletSocio && walletSocio.apple) && !esAndroid;
    var google = !!(walletSocio && walletSocio.google) && !esIos;
    $('wallet-apple').hidden = !apple;
    $('wallet-google').hidden = !google;
    $('tarjeta-wallet').hidden = !apple && !google;
  }

  function ponerSocio(s, w) {
    socio = s;
    if (w !== undefined) walletSocio = w;
    if (!s) walletSocio = null;
    pintarWallet();
    pintarClub();
    if (socio && modalTarjeta.open) pintarTarjeta();
  }

  /* Ventana de acceso: pestañas «Unirme» y «Ya soy socio» */
  function pestanaClub(cual) {
    var alta = cual === 'alta';
    $('club-tab-alta').setAttribute('aria-selected', alta ? 'true' : 'false');
    $('club-tab-entrar').setAttribute('aria-selected', alta ? 'false' : 'true');
    $('club-tab-alta').tabIndex = alta ? 0 : -1;
    $('club-tab-entrar').tabIndex = alta ? -1 : 0;
    $('form-club-alta').hidden = !alta;
    $('form-club-entrar').hidden = alta;
    $('t-club-acceso').textContent = alta ? 'Únete al club' : 'Entra en tu tarjeta';
  }
  function abrirAccesoClub(cual) {
    pestanaClub(cual);
    $('aviso-club-alta').textContent = '';
    $('aviso-club-entrar').textContent = '';
    abrir(modalClub);
    setTimeout(function () { (cual === 'alta' ? $('club-nombre') : $('club-entrar-email')).focus(); }, 60);
  }
  $('club-tab-alta').addEventListener('click', function () { pestanaClub('alta'); });
  $('club-tab-entrar').addEventListener('click', function () { pestanaClub('entrar'); });
  document.querySelectorAll('[data-club-alta]').forEach(function (b) { b.addEventListener('click', function () { abrirAccesoClub('alta'); }); });
  document.querySelectorAll('[data-club-entrar]').forEach(function (b) { b.addEventListener('click', function () { abrirAccesoClub('entrar'); }); });

  /* La tarjeta se actualiza sola mientras está abierta */
  var relojTarjeta = null;
  function abrirTarjeta() {
    if (!socio) { abrirAccesoClub('entrar'); return; }
    sellosVistos = null;
    $('form-baja').hidden = true;
    pintarTarjeta();
    abrir(modalTarjeta);
    clearInterval(relojTarjeta);
    relojTarjeta = setInterval(function () {
      if (document.hidden || !modalTarjeta.open) return;
      api('GET', '/api/club/yo').then(function (r) {
        if (!r.socio) { ponerSocio(null); cerrar(modalTarjeta); abrirAccesoClub('entrar'); return; }
        var cambio = !socio || r.socio.sellos !== socio.sellos || r.socio.historial.length !== socio.historial.length ||
          (r.socio.historial[0] && socio.historial[0] && r.socio.historial[0].t !== socio.historial[0].t);
        socio = r.socio;
        if (r.wallet) { walletSocio = r.wallet; pintarWallet(); }
        if (cambio) { pintarTarjeta(); pintarClub(); }
      }).catch(function () {});
    }, 5000);
  }
  modalTarjeta.addEventListener('close', function () { clearInterval(relojTarjeta); relojTarjeta = null; });
  document.querySelectorAll('[data-abrir-tarjeta]').forEach(function (b) { b.addEventListener('click', abrirTarjeta); });
  document.querySelectorAll('[data-enlace-club]').forEach(function (a) {
    a.addEventListener('click', function (e) { if (socio) { e.preventDefault(); abrirTarjeta(); } });
  });

  function enviarClub(form, ruta, datos, aviso) {
    var boton = form.querySelector('button[type="submit"]');
    boton.disabled = true;
    aviso.textContent = '';
    return api('POST', ruta, datos).then(function (r) {
      form.reset();
      ponerSocio(r.socio, r.wallet);
      cerrar(modalClub);
      abrirTarjeta();
    }).catch(function (err) {
      aviso.textContent = err.message;
    }).then(function () { boton.disabled = false; });
  }
  $('form-club-alta').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var aviso = $('aviso-club-alta');
    if (f.nombre.value.trim().length < 2) { aviso.textContent = 'Escribe tu nombre para la tarjeta.'; f.nombre.focus(); return; }
    if (f.email.value.trim().indexOf('@') < 1) { aviso.textContent = 'Revisa el email: parece que le falta algo.'; f.email.focus(); return; }
    if (f.clave.value.length < 8) { aviso.textContent = 'La contraseña necesita al menos 8 caracteres.'; f.clave.focus(); return; }
    if (!f.acepto.checked) { aviso.textContent = 'Para unirte tienes que aceptar que guardemos tus datos del club.'; return; }
    enviarClub(f, '/api/club/alta', {
      nombre: f.nombre.value, email: f.email.value, telefono: f.telefono.value,
      clave: f.clave.value, acepto: true, web: f.web.value
    }, aviso);
  });
  $('form-club-entrar').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var aviso = $('aviso-club-entrar');
    if (!f.email.value.trim() || !f.clave.value) { aviso.textContent = 'Escribe tu email y tu contraseña.'; return; }
    enviarClub(f, '/api/club/entrar', { email: f.email.value, clave: f.clave.value }, aviso);
  });

  $('club-salir').addEventListener('click', function () {
    api('POST', '/api/club/salir').catch(function () {}).then(function () {
      ponerSocio(null);
      cerrar(modalTarjeta);
    });
  });
  $('club-baja').addEventListener('click', function () {
    $('form-baja').hidden = false;
    $('aviso-baja').textContent = '';
    $('baja-clave').focus();
  });
  $('baja-cancelar').addEventListener('click', function () { $('form-baja').reset(); $('form-baja').hidden = true; });
  $('form-baja').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (!f.clave.value) { $('aviso-baja').textContent = 'Escribe tu contraseña para confirmarlo.'; return; }
    api('POST', '/api/club/baja', { clave: f.clave.value }).then(function () {
      f.reset();
      ponerSocio(null);
      cerrar(modalTarjeta);
    }).catch(function (err) { $('aviso-baja').textContent = err.message; });
  });

  /* ---------- Reseñas ----------
     Las publicadas salen en un slider de tarjetas (3 a la vez en el ordenador, 2 en la tableta
     y 1 asomando la siguiente en el móvil), con la nota media arriba. Se pasa con el dedo,
     arrastrando con el ratón o con el teclado; la barra de abajo indica por dónde vas.
     Las nuevas llegan al panel «por revisar» y no salen hasta que el personal las publica. */
  var modalResena = $('modal-resena');
  var formResena = $('form-resena');
  var listaResenas = $('resenas-lista');
  var controlesResenas = $('resenas-controles');
  var barraResenas = $('resenas-progreso');
  var opiniones = { lista: [], total: 0, media: 0, cargadas: false, error: false };
  var NOTAS_ESTRELLAS = ['Toca las estrellas para valorar', 'Mal', 'Regular', 'Bien', 'Muy bien', '¡Genial!'];
  var valorResena = 0;

  function resenasActivas() {
    var r = estado.datos && estado.datos.resenas;
    return !(r && r.activo === false);
  }
  function numeroBonito(n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.', ','); }
  function svgEstrella() {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(ns, 'use');
    u.setAttribute('href', '#i-estrella');
    s.appendChild(u);
    return s;
  }
  function dibujarEstrellas(cont, n) {
    cont.innerHTML = '';
    var llenas = Math.round(n);
    for (var i = 1; i <= 5; i++) {
      var s = svgEstrella();
      if (i <= llenas) s.setAttribute('class', 'es-llena');
      cont.appendChild(s);
    }
    cont.setAttribute('role', 'img');
    cont.setAttribute('aria-label', t('{n} de 5 estrellas', { n: n % 1 ? numeroBonito(n) : String(n) }));
  }

  function tarjetaResena(r) {
    var li = el('li', 'resena');
    var cab = el('div', 'resena__cabeza');
    var est = el('span', 'estrellas estrellas--peque');
    dibujarEstrellas(est, r.estrellas);
    cab.appendChild(est);
    var fecha = el('time', 'resena__fecha', fMesAnio.format(new Date(r.fecha)));
    fecha.dateTime = String(r.fecha).slice(0, 10);
    cab.appendChild(fecha);
    li.appendChild(cab);
    var cita = el('blockquote', 'resena__texto');
    cita.setAttribute('translate', 'no');   // lo que escribe la gente no se traduce
    cita.lang = 'es';
    cita.appendChild(el('p', null, r.texto));
    li.appendChild(cita);
    var autor = el('div', 'resena__autor');
    var inicial = el('span', 'resena__inicial', (Array.from(r.nombre)[0] || '').toUpperCase());
    inicial.setAttribute('aria-hidden', 'true');
    autor.appendChild(inicial);
    var quien = el('div', 'resena__quien');
    var nombreAutor = el('span', 'resena__nombre', r.nombre);
    nombreAutor.setAttribute('translate', 'no');
    quien.appendChild(nombreAutor);
    if (r.socio) quien.appendChild(el('span', 'resena__socio', 'Socio del club'));
    autor.appendChild(quien);
    li.appendChild(autor);
    if (r.respuesta) {
      var resp = el('div', 'resena__respuesta');
      resp.appendChild(el('p', 'meta', 'Respuesta de SOÑO'));
      var textoResp = el('p', null, r.respuesta);
      textoResp.setAttribute('translate', 'no');
      textoResp.lang = 'es';
      resp.appendChild(textoResp);
      li.appendChild(resp);
    }
    return li;
  }

  function pintarResenas() {
    var activas = resenasActivas();
    document.querySelectorAll('[data-resenas]').forEach(function (n) { n.hidden = !activas; });
    ajustarMenu();
    if (!activas) {
      if (modalResena.open) cerrar(modalResena);
      return;
    }
    $('resenas-media').hidden = !opiniones.total;
    if (opiniones.total) {
      $('resenas-nota').textContent = numeroBonito(opiniones.media);
      dibujarEstrellas($('resenas-estrellas'), opiniones.media);
      $('resenas-total').textContent = opiniones.total === 1 ? t('1 reseña') : t('{n} reseñas', { n: opiniones.total });
    }
    listaResenas.innerHTML = '';
    listaResenas.scrollLeft = 0;
    if (opiniones.error) {
      listaResenas.appendChild(el('li', 'estado-vacio', 'Ahora mismo no se pueden cargar las reseñas.'));
    } else if (opiniones.cargadas && !opiniones.lista.length) {
      var vacio = el('li', 'resenas__vacio');
      vacio.appendChild(svgUso('taza'));
      var txt = el('div', 'resenas__vacio-texto');
      txt.appendChild(el('p', 'resenas__vacio-titulo', 'Aún no hay reseñas'));
      txt.appendChild(el('p', null, '¿Ya nos conoces? Cuéntanos qué tal: la tuya puede ser la primera.'));
      vacio.appendChild(txt);
      var b = el('button', 'boton boton--borde', 'Escribir la primera');
      b.type = 'button';
      b.addEventListener('click', abrirResena);
      vacio.appendChild(b);
      listaResenas.appendChild(vacio);
    } else {
      opiniones.lista.forEach(function (r) { listaResenas.appendChild(tarjetaResena(r)); });
      marcarResenasLargas();
    }
    actualizarSlider();
  }

  /* Las reseñas largas se cortan a unas líneas, con «Leer entera» para verlas completas */
  function marcarResenasLargas() {
    listaResenas.querySelectorAll('.resena').forEach(function (li) {
      var cortados = li.querySelectorAll('.resena__texto p, .resena__respuesta p:last-child');
      var hayMas = Array.prototype.some.call(cortados, function (p) { return p.scrollHeight > p.clientHeight + 2; });
      if (!hayMas) return;
      var b = el('button', 'resena__mas', 'Leer entera');
      b.type = 'button';
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () {
        var abierta = li.classList.toggle('es-entera');
        b.textContent = abierta ? 'Leer menos' : 'Leer entera';
        b.setAttribute('aria-expanded', abierta ? 'true' : 'false');
      });
      li.querySelector('.resena__texto').appendChild(b);
    });
  }

  /* El slider: barra de progreso y arrastre con el ratón */
  function suaveONo() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }
  function actualizarSlider() {
    var max = listaResenas.scrollWidth - listaResenas.clientWidth;
    var desliza = max > 4 && !!listaResenas.querySelector('.resena');
    controlesResenas.hidden = !desliza;
    listaResenas.classList.toggle('desliza', desliza);
    if (!desliza) return;
    var visible = listaResenas.clientWidth / listaResenas.scrollWidth;
    var pos = Math.min(1, Math.max(0, listaResenas.scrollLeft / max));
    barraResenas.style.width = (visible * 100).toFixed(2) + '%';
    barraResenas.style.left = (pos * (1 - visible) * 100).toFixed(2) + '%';
  }
  var sliderPendiente = false;
  listaResenas.addEventListener('scroll', function () {
    if (sliderPendiente) return;
    sliderPendiente = true;
    requestAnimationFrame(function () { sliderPendiente = false; actualizarSlider(); });
  }, { passive: true });
  window.addEventListener('resize', actualizarSlider);

  // Arrastrar con el ratón (con el dedo ya se desliza solo)
  (function () {
    var arrastre = null;
    listaResenas.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !listaResenas.classList.contains('desliza')) return;
      arrastre = { x: e.clientX, inicio: listaResenas.scrollLeft, movido: false, id: e.pointerId };
    });
    listaResenas.addEventListener('pointermove', function (e) {
      if (!arrastre) return;
      var dx = e.clientX - arrastre.x;
      if (!arrastre.movido) {
        if (Math.abs(dx) < 6) return;
        arrastre.movido = true;
        listaResenas.classList.add('arrastrando');
        try { listaResenas.setPointerCapture(arrastre.id); } catch (err) { /* sin captura, también vale */ }
      }
      listaResenas.scrollLeft = arrastre.inicio - dx;
    });
    function soltar() {
      if (!arrastre) return;
      var movido = arrastre.movido;
      arrastre = null;
      if (!movido) return;
      listaResenas.classList.remove('arrastrando');
      // Queda encajada en la tarjeta más cercana
      var primera = listaResenas.firstElementChild;
      var mejor = 0;
      Array.prototype.forEach.call(listaResenas.children, function (li) {
        var x = li.offsetLeft - primera.offsetLeft;
        if (Math.abs(x - listaResenas.scrollLeft) < Math.abs(mejor - listaResenas.scrollLeft)) mejor = x;
      });
      listaResenas.scrollTo({ left: mejor, behavior: suaveONo() });
      // El clic que sigue al arrastre no cuenta (no abre «Leer entera» sin querer)
      function parar(ev) { ev.stopPropagation(); ev.preventDefault(); }
      listaResenas.addEventListener('click', parar, true);
      setTimeout(function () { listaResenas.removeEventListener('click', parar, true); }, 0);
    }
    listaResenas.addEventListener('pointerup', soltar);
    listaResenas.addEventListener('pointercancel', soltar);
  })();

  function cargarResenas() {
    if (!resenasActivas()) { pintarResenas(); return; }
    api('GET', '/api/resenas').then(function (r) {
      opiniones.lista = r.resenas || [];
      opiniones.total = r.total || 0;
      opiniones.media = r.media || 0;
      opiniones.cargadas = true;
      opiniones.error = false;
      pintarResenas();
    }).catch(function () {
      opiniones.error = !opiniones.cargadas;
      pintarResenas();
    });
  }

  /* Ventana para escribir una reseña: estrellas, nombre y comentario */
  function pintarEstrellasElegidas(n) {
    document.querySelectorAll('#elegir-estrellas label').forEach(function (l, i) { l.classList.toggle('es-llena', i < n); });
    $('resena-valoracion').textContent = NOTAS_ESTRELLAS[n] || NOTAS_ESTRELLAS[0];
  }
  document.querySelectorAll('#elegir-estrellas input').forEach(function (input) {
    input.addEventListener('change', function () {
      valorResena = Number(input.value);
      pintarEstrellasElegidas(valorResena);
    });
  });
  document.querySelectorAll('#elegir-estrellas label').forEach(function (l, i) {
    l.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pintarEstrellasElegidas(i + 1); });
  });
  document.querySelector('#elegir-estrellas .elegir-estrellas__fila').addEventListener('pointerleave', function () {
    pintarEstrellasElegidas(valorResena);
  });
  $('resena-texto').addEventListener('input', function () {
    $('resena-contador').textContent = $('resena-texto').value.length + ' / 600';
  });
  formResena.addEventListener('input', function () { $('aviso-resena').textContent = ''; });
  formResena.addEventListener('change', function () { $('aviso-resena').textContent = ''; });

  function abrirResena() {
    if (!resenasActivas()) return;
    formResena.hidden = false;
    $('resena-gracias').hidden = true;
    $('aviso-resena').textContent = '';
    if (socio && !formResena.nombre.value) formResena.nombre.value = socio.nombre.split(' ')[0];
    abrir(modalResena);
  }
  document.querySelectorAll('[data-escribir-resena]').forEach(function (b) { b.addEventListener('click', abrirResena); });

  formResena.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = formResena;
    var aviso = $('aviso-resena');
    if (!valorResena) { aviso.textContent = 'Elige de 1 a 5 estrellas.'; f.querySelector('input[name="estrellas"]').focus(); return; }
    if (f.nombre.value.trim().length < 2) { aviso.textContent = 'Escribe tu nombre: así saldrá en la reseña.'; f.nombre.focus(); return; }
    if (f.texto.value.trim().length < 10) { aviso.textContent = 'Cuéntanos un poco más: al menos 10 caracteres.'; f.texto.focus(); return; }
    if (!f.acepto.checked) { aviso.textContent = 'Para publicarla necesitamos que aceptes que salga con tu nombre.'; f.acepto.focus(); return; }
    var boton = f.querySelector('button[type="submit"]');
    boton.disabled = true;
    aviso.textContent = '';
    api('POST', '/api/resenas', {
      estrellas: valorResena, nombre: f.nombre.value, texto: f.texto.value, acepto: true, web: f.web.value
    }).then(function () {
      f.reset();
      valorResena = 0;
      pintarEstrellasElegidas(0);
      $('resena-contador').textContent = '0 / 600';
      f.hidden = true;
      $('resena-gracias').hidden = false;
      $('resena-gracias').querySelector('button').focus();
    }).catch(function (err) {
      aviso.textContent = err.message;
    }).then(function () { boton.disabled = false; });
  });

  /* ---------- Acceso al panel ---------- */
  function abrirLogin(mensaje) {
    $('form-login').reset();
    $('aviso-login').textContent = mensaje || '';
    abrir(modalLogin);
    setTimeout(function () { $('login-usuario').focus(); }, 50);
  }

  /* Logo de la cabecera: un toque lleva al inicio; dos toques seguidos abren el panel de administración.
     También se entra con «#panel» al final de la dirección (por ejemplo gruposono.com/#panel). */
  function entrarAlPanel() {
    // El panel va en castellano (y edita los textos en castellano): desde /gl o /en se va a la web en castellano
    if (IDIOMA !== 'es') { recordarIdioma('es'); location.href = '/#panel'; return; }
    api('GET', '/api/sesion').then(function (r) {
      if (r.admin) abrirPanel(); else abrirLogin();
    }).catch(function () { abrirLogin(); });
  }
  function irAlInicio() {
    if (raiz.classList.contains('menu-abierto')) $('menu-boton').click();
    if (enPaginaCarta) { location.href = ruta('/'); return; }
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: sinMovimiento ? 'auto' : 'smooth' });
  }
  (function () {
    var ESPERA = 350;   // ms entre los dos toques
    var ultimo = 0;
    var pendiente = null;
    $('logo').addEventListener('click', function () {
      var ahora = Date.now();
      if (ahora - ultimo < ESPERA) {
        ultimo = 0;
        clearTimeout(pendiente);
        pendiente = null;
        entrarAlPanel();
        return;
      }
      ultimo = ahora;
      // En la portada sube al momento; desde la página de la carta espera un poco por si llega el segundo toque
      if (!enPaginaCarta) irAlInicio();
      else pendiente = setTimeout(function () { pendiente = null; irAlInicio(); }, ESPERA);
    });
  })();

  $('form-login').addEventListener('submit', function (e) {
    e.preventDefault();
    var boton = e.target.querySelector('button[type="submit"]');
    boton.disabled = true;
    $('aviso-login').textContent = '';
    api('POST', '/api/login', { usuario: $('login-usuario').value, clave: $('login-clave').value }).then(function () {
      cerrar(modalLogin);
      abrirPanel();
    }).catch(function (err) {
      $('aviso-login').textContent = err.message;
      $('login-clave').value = '';
      $('login-clave').focus();
    }).then(function () {
      boton.disabled = false;
    });
  });

  $('cerrar-sesion').addEventListener('click', function () {
    api('POST', '/api/logout').catch(function () {}).then(function () { cerrar(modalAdmin); });
  });

  /* ---------- Panel de administración ---------- */
  var pestana = 'datos';   // el panel se abre en Ajustes
  var borradores = {};
  var sucio = {};
  var guardando = false;
  var cuerpo = $('admin-cuerpo');
  var estadoPanel = $('admin-estado');
  var btnGuardar = $('admin-guardar');
  var btnDescartar = $('admin-descartar');

  function sesionCaducada(err) {
    if (err && err.status === 401) {
      cerrar(modalAdmin);
      abrirLogin('Tu sesión ha caducado. Vuelve a entrar; tus cambios sin guardar siguen en el panel.');
      return true;
    }
    return false;
  }

  function vacio(k) {
    if (k === 'carta') return { categorias: [], productos: [] };
    if (k === 'galeria') return { fotos: PIES_GALERIA.map(function (pie, i) { return { id: 'g' + (i + 1), pie: pie, foto: null }; }) };
    if (k === 'horario') return { dias: DIAS_SEMANA.map(function (dia) { return { dia: dia, texto: '' }; }), manana: [], tarde: [] };
    if (k === 'textos') return { menu: clonar(MENU_INICIAL), textos: {} };
    if (k === 'mes') return { items: [] };
    if (k === 'traducciones') return { gl: {}, en: {} };
    return { direccion: '', email: '', telefono: '', instagram: '', whatsapp: '', abrimosPronto: true, paraLlevar: true, domicilio: true };
  }
  function normalizar(k, b) {
    if (k === 'textos') {
      if (!Array.isArray(b.menu) || !b.menu.length) b.menu = clonar(MENU_INICIAL);
      if (!b.textos || typeof b.textos !== 'object') b.textos = {};
    }
    if (k === 'mes' && !Array.isArray(b.items)) b.items = [];
    if (k === 'traducciones') ['gl', 'en'].forEach(function (i) { if (!b[i] || typeof b[i] !== 'object') b[i] = {}; });
    if (k === 'carta' && !Array.isArray(b.productos)) b.productos = [];
    if (k === 'carta' && !Array.isArray(b.categorias)) b.categorias = [];
    if (k === 'galeria' && (!Array.isArray(b.fotos) || !b.fotos.length)) b.fotos = vacio('galeria').fotos;
    if (k === 'horario') {
      var porDia = {};
      (Array.isArray(b.dias) ? b.dias : []).forEach(function (d) { if (d && d.dia) porDia[d.dia] = d.texto || ''; });
      b.dias = DIAS_SEMANA.map(function (dia) { return { dia: dia, texto: porDia[dia] || '' }; });
      if (!Array.isArray(b.manana)) b.manana = [];
      if (!Array.isArray(b.tarde)) b.tarde = [];
    }
    if (k === 'datos' && b.abrimosPronto === undefined) b.abrimosPronto = true;
    if (k === 'datos' && (!b.portada || typeof b.portada !== 'object')) b.portada = { video: null, poster: null, videoMovil: null, posterMovil: null };
    if (k === 'datos' && (!b.asistente || typeof b.asistente !== 'object')) b.asistente = { activo: true, nombre: 'Soñito' };
    if (k === 'datos' && b.paraLlevar === undefined) b.paraLlevar = true;
    if (k === 'datos' && b.domicilio === undefined) b.domicilio = true;
    if (k === 'datos' && !Array.isArray(b.zonas)) b.zonas = clonar(ZONAS_INICIALES);
    if (k === 'datos' && (!b.club || typeof b.club !== 'object')) b.club = { activo: true, sellos: 10, premio: 'un desayuno gratis' };
    if (k === 'datos' && (!b.resenas || typeof b.resenas !== 'object')) b.resenas = { activo: true };
    if (k === 'datos' && (!b.legal || typeof b.legal !== 'object')) b.legal = { titular: '', nif: '', domicilio: '', email: '', registro: '' };
    if (k === 'carta') b.productos.forEach(function (p) { if (!Array.isArray(p.alergenos)) p.alergenos = []; });
    return b;
  }
  function borrador(k) {
    if (!borradores[k] || !sucio[k]) borradores[k] = normalizar(k, clonar(estado[k] || vacio(k)));
    return borradores[k];
  }
  function claveActual() { return CLAVE_DE[pestana] || null; }
  function clavesActuales() { return CLAVES_PESTANA[pestana] || (CLAVE_DE[pestana] ? [CLAVE_DE[pestana]] : []); }
  function haySucio() { return clavesActuales().some(function (k) { return sucio[k]; }); }
  function marcar() {
    var ks = clavesActuales();
    if (!ks.length) return;
    ks.forEach(function (k) { sucio[k] = true; });
    btnDescartar.disabled = false;
    mostrarEstado('Hay cambios sin guardar.');
  }
  function mostrarEstado(t, esError) {
    estadoPanel.textContent = t || '';
    estadoPanel.classList.toggle('es-error', !!esError);
  }

  function abrirPanel() {
    abrir(modalAdmin);
    pintarPanel();
    actualizarContadores();
  }

  document.querySelectorAll('.pestana').forEach(function (t) {
    t.addEventListener('click', function () { cambiarPestana(t.getAttribute('data-pestana')); });
    t.addEventListener('keydown', function (e) {
      var tabs = Array.prototype.slice.call(document.querySelectorAll('.pestana'));
      var i = tabs.indexOf(t);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var sig = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        sig.focus();
        cambiarPestana(sig.getAttribute('data-pestana'));
      }
    });
  });
  function cambiarPestana(nombre) {
    pararEscaner();
    pestana = nombre;
    document.querySelectorAll('.pestana').forEach(function (t) {
      var activa = t.getAttribute('data-pestana') === nombre;
      t.setAttribute('aria-selected', activa ? 'true' : 'false');
      t.tabIndex = activa ? 0 : -1;
      if (activa) cuerpo.setAttribute('aria-labelledby', t.id);
    });
    pintarPanel();
    cuerpo.scrollTop = 0;
  }

  /* Lleva un campo al centro del panel moviendo solo la zona de contenido
     (scrollIntoView también desplazaría la ventana del panel y taparía la cabecera) */
  function enfocarEnPanel(campo) {
    campo.focus({ preventScroll: true });
    var arriba = campo.getBoundingClientRect().top - cuerpo.getBoundingClientRect().top + cuerpo.scrollTop;
    cuerpo.scrollTop = Math.max(0, arriba - cuerpo.clientHeight / 2);
    modalAdmin.scrollTop = 0;
  }
  var ultimaPestanaPintada = null;
  function pintarPanel() {
    var k = claveActual();
    // Al redibujar la misma pestaña (añadir, mover o borrar algo) se mantiene la posición de lectura
    var mismaPestana = ultimaPestanaPintada === pestana;
    var posicion = cuerpo.scrollTop;
    ultimaPestanaPintada = pestana;
    cuerpo.innerHTML = '';
    btnGuardar.hidden = !k;
    btnDescartar.hidden = !k;
    if (k && !cargado) { cuerpo.appendChild(el('p', 'estado-vacio', 'Cargando…')); return; }
    if (pestana === 'carta') panelCarta();
    if (pestana === 'fotos') panelFotos();
    if (pestana === 'horarios') panelHorarios();
    if (pestana === 'datos') panelDatos();
    if (pestana === 'textos') panelTextos();
    if (pestana === 'idiomas') panelIdiomas();
    if (pestana === 'reservas') panelReservas();
    if (pestana === 'pedidos') panelPedidos();
    if (pestana === 'mensajes') panelMensajes();
    if (pestana === 'club') panelClub();
    if (pestana === 'resenas') panelResenas();
    if (pestana === 'historial') panelHistorial();
    cuerpo.scrollTop = mismaPestana ? posicion : 0;
    if (!guardando) mostrarEstado(k && haySucio() ? 'Hay cambios sin guardar.' : '');
    btnDescartar.disabled = !(k && haySucio());
    btnGuardar.disabled = guardando;
  }

  /* Campos reutilizables del panel */
  function campoTexto(id, etiqueta, valor, alCambiar, extra) {
    var c = el('div', 'campo');
    var l = el('label', null, etiqueta); l.htmlFor = id;
    var i = el('input'); i.id = id; i.type = 'text'; i.value = valor || '';
    if (extra) Object.keys(extra).forEach(function (a) { i.setAttribute(a, extra[a]); });
    i.addEventListener('input', function () { alCambiar(i.value); marcar(); });
    c.appendChild(l); c.appendChild(i);
    return c;
  }
  function campoArea(id, etiqueta, valor, alCambiar) {
    var c = el('div', 'campo');
    var l = el('label', null, etiqueta); l.htmlFor = id;
    var t = el('textarea'); t.id = id; t.value = valor || ''; t.style.minHeight = '76px';
    t.addEventListener('input', function () { alCambiar(t.value); marcar(); });
    c.appendChild(l); c.appendChild(t);
    return c;
  }
  function botonMini(textoBoton, alPulsar, peligro) {
    var b = el('button', 'boton boton--borde boton--mini' + (peligro ? ' boton--peligro' : ''), textoBoton);
    b.type = 'button';
    b.addEventListener('click', alPulsar);
    return b;
  }
  function botonBorrar(textoBoton, alConfirmar) {
    var b = botonMini(textoBoton, function () {
      if (b.getAttribute('data-confirmar') === '1') { alConfirmar(); return; }
      b.setAttribute('data-confirmar', '1');
      b.textContent = '¿Seguro? Toca otra vez';
      setTimeout(function () {
        if (b.isConnected) { b.removeAttribute('data-confirmar'); b.textContent = textoBoton; }
      }, 4000);
    }, true);
    return b;
  }
  function botonFoto(id, textoBoton, alElegir, conVideo) {
    var w = el('span');
    var i = el('input', 'oculto');
    // «image/*» deja elegir también las fotos HEIC del iPhone (el navegador las pasa a JPG)
    i.type = 'file'; i.id = id; i.accept = conVideo ? 'image/*,video/mp4,video/quicktime,video/webm' : 'image/*';
    var l = el('label', 'boton boton--borde boton--mini', textoBoton);
    l.htmlFor = id;
    i.addEventListener('change', function () {
      var f = i.files && i.files[0];
      i.value = '';
      if (f) alElegir(f);
    });
    w.appendChild(i); w.appendChild(l);
    return w;
  }

  /* Pestaña: textos de la web y menú */
  var GRUPOS_TEXTOS = [
    ['Portada', [['portada.etiqueta', 'Frase de arriba (sale también en el menú del móvil)'], ['portada.aviso', 'Aviso «Abrimos pronto»'],
      ['portada.titulo', 'Título'], ['portada.titulo2', 'Título: parte en cursiva'], ['portada.texto', 'Texto', true]]],
    ['Así preparamos tu café', [['escena.etiqueta', 'Etiqueta'], ['escena.titulo', 'Título']]],
    ['Nosotros', [['nosotros.etiqueta', 'Etiqueta'], ['nosotros.titulo', 'Título'], ['nosotros.texto', 'Texto', true],
      ['nosotros.p1t', 'Punto 1: título'], ['nosotros.p1', 'Punto 1: texto', true], ['nosotros.p2t', 'Punto 2: título'], ['nosotros.p2', 'Punto 2: texto', true],
      ['nosotros.p3t', 'Punto 3: título'], ['nosotros.p3', 'Punto 3: texto', true]]],
    ['Carta', [['carta.etiqueta', 'Etiqueta'], ['carta.titulo', 'Título'], ['carta.texto', 'Texto', true]]],
    ['Carta: lo mejor del mes', [['mes.etiqueta', 'Etiqueta'], ['mes.titulo', 'Título'], ['mes.texto', 'Texto', true]]],
    ['Para llevar', [['llevar.etiqueta', 'Etiqueta'], ['llevar.titulo', 'Título'], ['llevar.texto', 'Texto (con envío a domicilio)', true],
      ['llevar.textoRecoger', 'Texto (si solo se puede recoger)', true], ['llevar.nota1', 'Nota 1'], ['llevar.nota2', 'Nota 2']]],
    ['Club', [['club.etiqueta', 'Etiqueta'], ['club.titulo', 'Título'], ['club.texto', 'Texto. {premio} se cambia por el premio de la pestaña Club', true],
      ['club.p1t', 'Paso 1: título'], ['club.p1', 'Paso 1: texto', true], ['club.p2t', 'Paso 2: título'], ['club.p2', 'Paso 2: texto', true],
      ['club.p3t', 'Paso 3: título'], ['club.p3', 'Paso 3: texto. {sellos} se cambia por el número de sellos', true]]],
    ['Galería', [['galeria.etiqueta', 'Etiqueta'], ['galeria.titulo', 'Título'], ['galeria.texto', 'Texto', true]]],
    ['Reseñas', [['resenas.etiqueta', 'Etiqueta'], ['resenas.titulo', 'Título']]],
    ['Visítanos', [['contacto.etiqueta', 'Etiqueta'], ['contacto.titulo', 'Título'], ['contacto.texto', 'Texto', true],
      ['escribenos.etiqueta', 'Escríbenos: etiqueta'], ['escribenos.titulo', 'Escríbenos: título'], ['escribenos.texto', 'Escríbenos: texto', true]]],
    ['Trabaja con nosotros', [['empleo.etiqueta', 'Etiqueta'], ['empleo.titulo', 'Título'], ['empleo.texto', 'Texto', true]]],
    ['Pie de página', [['pie.lema', 'Frase del pie', true]]]
  ];
  var NOTA_MENU = { llevar: 'solo sale si «Para llevar» está activo en Ajustes', club: 'solo sale con el club activo', galeria: 'solo sale si hay fotos en la galería', resenas: 'solo sale con las reseñas activas' };

  function panelTextos() {
    var b = borrador('textos');
    var base = estado.textosBase || {};
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Cambia los nombres y el orden del menú, y los textos de cada parte de la web. Si dejas un texto vacío, vuelve el original. Los cambios se ven en la web al pulsar «Guardar cambios», y quedan en «Historial».'));

    /* Menú: nombre y orden */
    var gMenu = el('section', 'admin__grupo textos-admin__menu');
    gMenu.appendChild(el('h3', null, 'Menú'));
    gMenu.appendChild(el('p', 'admin__ayuda', 'El orden es el mismo arriba, en el menú del móvil y en el pie de la web.'));
    var lista = el('ol', 'textos-admin__lista');
    b.menu.forEach(function (m, n) {
      var li = el('li', 'textos-admin__fila');
      var campo = el('div', 'campo');
      var original = (MENU_INICIAL.filter(function (x) { return x.id === m.id; })[0] || {}).texto || '';
      var l = el('label', null, NOTA_MENU[m.id] ? original + ' (' + NOTA_MENU[m.id] + ')' : original);
      l.htmlFor = 'adm-menu-' + m.id;
      var i = el('input'); i.id = 'adm-menu-' + m.id; i.type = 'text'; i.value = m.texto || ''; i.maxLength = 30; i.placeholder = original;
      i.addEventListener('input', function () { m.texto = i.value; marcar(); });
      campo.appendChild(l); campo.appendChild(i);
      li.appendChild(campo);
      var acc = el('div', 'acciones-mini');
      var subir = botonMini('↑', function () { moverMenu(n, -1); });
      subir.disabled = n === 0; subir.setAttribute('aria-label', 'Subir «' + (m.texto || original) + '» en el menú');
      var bajar = botonMini('↓', function () { moverMenu(n, 1); });
      bajar.disabled = n === b.menu.length - 1; bajar.setAttribute('aria-label', 'Bajar «' + (m.texto || original) + '» en el menú');
      acc.appendChild(subir); acc.appendChild(bajar);
      li.appendChild(acc);
      lista.appendChild(li);
    });
    function moverMenu(n, d) {
      var j = n + d;
      if (j < 0 || j >= b.menu.length) return;
      var x = b.menu[n]; b.menu[n] = b.menu[j]; b.menu[j] = x;
      marcar();
      pintarPanel();
      var boton = document.querySelector('#adm-menu-' + x.id);
      if (boton) enfocarEnPanel(boton);
    }
    gMenu.appendChild(lista);
    gMenu.appendChild(botonMini('Volver al menú original', function () { b.menu = clonar(MENU_INICIAL); marcar(); pintarPanel(); }));
    cuerpo.appendChild(gMenu);

    /* Textos de cada parte */
    GRUPOS_TEXTOS.forEach(function (grupo) {
      var g = el('section', 'admin__grupo textos-admin__grupo');
      g.appendChild(el('h3', null, grupo[0]));
      grupo[1].forEach(function (c) {
        var clave = c[0];
        var id = 'adm-texto-' + clave.replace(/\./g, '-');
        var valor = b.textos[clave] || base[clave] || '';
        var alCambiar = function (v) {
          var limpio = String(v || '').replace(/\r\n?/g, '\n').trim();
          if (!limpio || limpio === base[clave]) delete b.textos[clave]; else b.textos[clave] = limpio;
        };
        var campo = c[2] ? campoArea(id, c[1], valor, alCambiar) : campoTexto(id, c[1], valor, alCambiar, { maxlength: '200' });
        var entrada = campo.querySelector('input, textarea');
        if (base[clave]) entrada.placeholder = base[clave];
        if (c[2]) entrada.maxLength = 600;
        g.appendChild(campo);
      });
      var hayCambios = grupo[1].some(function (c) { return b.textos[c[0]]; });
      if (hayCambios) {
        g.appendChild(botonMini('Volver a los textos originales de «' + grupo[0] + '»', function () {
          grupo[1].forEach(function (c) { delete b.textos[c[0]]; });
          marcar();
          pintarPanel();
        }));
      }
      cuerpo.appendChild(g);
    });
  }

  /* Pestaña: idiomas
     La web se ve también en gallego (/gl) y en inglés (/en). Lo fijo (botones, avisos, textos legales…)
     ya viene traducido; aquí están las traducciones de lo que se escribe en el panel: textos, carta,
     lo mejor del mes, fotos, horario, el premio del club y las zonas. Cada traducción va con su texto
     en castellano: si ese texto cambia, hay que traducirlo otra vez (hasta entonces sale en castellano). */
  var memoriaIdiomas = null;          // las traducciones que ya trae la web
  var filtroIdiomas = null;           // 'faltan' o 'todo'
  var NOMBRE_IDIOMA = { gl: 'Galego', en: 'English' };
  function textosTraducibles() {
    var lista = [];
    var vistos = {};
    function poner(grupo, que, es) {
      es = String(es || '').trim();
      if (!es || vistos[es]) return;
      vistos[es] = true;
      lista.push({ grupo: grupo, que: que, es: es });
    }
    var t = estado.textos || {};
    var base = estado.textosBase || {};
    (Array.isArray(t.menu) && t.menu.length ? t.menu : MENU_INICIAL).forEach(function (m) { poner('Textos', 'Menú', m.texto); });
    GRUPOS_TEXTOS.forEach(function (g) {
      g[1].forEach(function (c) { poner('Textos', g[0] + ' · ' + c[1].replace(/\. \{.*$/, ''), (t.textos && t.textos[c[0]]) || base[c[0]]); });
    });
    categorias().forEach(function (c) {
      poner('Carta', 'Grupo', c.nombre);
      poner('Carta', 'Grupo «' + c.nombre + '» · frase', c.desc);
      productos().forEach(function (p) {
        if (p.cat !== c.id) return;
        poner('Carta', 'Producto', p.nombre);
        poner('Carta', p.nombre + ' · descripción', p.desc);
        (Array.isArray(p.etiquetas) ? p.etiquetas : []).forEach(function (x) { poner('Carta', 'Etiqueta', x); });
      });
    });
    ((estado.mes && estado.mes.items) || []).forEach(function (x, i) {
      poner('Lo mejor del mes', 'Destacado ' + (i + 1) + ' · etiqueta', x.etiqueta);
      poner('Lo mejor del mes', 'Destacado ' + (i + 1) + ' · nombre', x.nombre);
      poner('Lo mejor del mes', 'Destacado ' + (i + 1) + ' · texto', x.desc);
    });
    ((estado.galeria && estado.galeria.fotos) || []).forEach(function (f) { if (f.foto) poner('Fotos', 'Pie de foto', f.pie); });
    ((estado.horario && estado.horario.dias) || []).forEach(function (d) { if (/[a-záéíóúñ]/i.test(d.texto || '')) poner('Horarios', d.dia, d.texto); });
    var d = estado.datos || {};
    if (d.club) poner('Club', 'Premio', d.club.premio);
    (Array.isArray(d.zonas) ? d.zonas : []).forEach(function (z) { poner('Ajustes', 'Zona del local', z.nombre); });
    return lista;
  }
  function panelIdiomas() {
    if (!memoriaIdiomas) {
      cuerpo.appendChild(el('p', 'estado-vacio', 'Cargando…'));
      api('GET', '/api/idiomas').then(function (m) { memoriaIdiomas = m; if (pestana === 'idiomas') pintarPanel(); })
        .catch(function (err) { if (!sesionCaducada(err)) mostrarEstado(err.message, true); });
      return;
    }
    var b = borrador('traducciones');
    var lista = textosTraducibles();
    function valor(i, es) { return b[i][es] || memoriaIdiomas[i][es] || ''; }
    var faltan = lista.filter(function (x) { return !valor('gl', x.es) || !valor('en', x.es); });
    if (!filtroIdiomas) filtroIdiomas = faltan.length ? 'faltan' : 'todo';

    cuerpo.appendChild(el('p', 'admin__ayuda', 'La web también se ve en gallego y en inglés: cada visitante lo elige en el menú. Los botones, los avisos y los textos legales ya están traducidos. Aquí están las traducciones de lo que escribes en el panel. Si un texto no tiene traducción, sale en castellano.'));
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Si cambias un texto en castellano (en Textos, Carta…), hay que volver a traducirlo aquí.'));

    var barra = el('div', 'acciones-mini idiomas-admin__barra');
    [['faltan', 'Sin traducir (' + faltan.length + ')'], ['todo', 'Todo (' + lista.length + ')']].forEach(function (f) {
      var bt = botonMini(f[1], function () { filtroIdiomas = f[0]; pintarPanel(); });
      bt.setAttribute('aria-pressed', filtroIdiomas === f[0] ? 'true' : 'false');
      barra.appendChild(bt);
    });
    if (faltan.length) {
      barra.appendChild(botonMini('Copiar lo que falta', function () {
        var txt = faltan.map(function (x) { return x.es; }).join('\n\n');
        var hecho = function () { mostrarEstado('Copiado: ' + faltan.length + (faltan.length === 1 ? ' texto' : ' textos') + ' sin traducir.'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(hecho, function () { descargarTexto('sin-traducir.txt', txt); });
        else descargarTexto('sin-traducir.txt', txt);
      }));
    }
    var ver = el('span', 'idiomas-admin__ver');
    ver.appendChild(document.createTextNode('Ver la web: '));
    ['gl', 'en'].forEach(function (i, n) {
      var a = el('a', null, NOMBRE_IDIOMA[i] + ' ↗');
      a.href = '/' + i; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('translate', 'no');
      if (n) ver.appendChild(document.createTextNode(' · '));
      ver.appendChild(a);
    });
    barra.appendChild(ver);
    cuerpo.appendChild(barra);

    var mostrar = filtroIdiomas === 'faltan' ? faltan : lista;
    if (!mostrar.length) {
      cuerpo.appendChild(el('p', 'estado-vacio', filtroIdiomas === 'faltan' ? 'Todo está traducido.' : 'Todavía no hay textos que traducir.'));
      return;
    }
    var grupoActual = null;
    var seccion = null;
    mostrar.forEach(function (x, n) {
      if (x.grupo !== grupoActual) {
        grupoActual = x.grupo;
        seccion = el('section', 'admin__grupo idiomas-admin__grupo');
        seccion.appendChild(el('h3', null, x.grupo));
        cuerpo.appendChild(seccion);
      }
      var fila = el('div', 'idiomas-admin__fila');
      var cab = el('div', 'idiomas-admin__es');
      cab.appendChild(el('span', 'idiomas-admin__que', x.que));
      cab.appendChild(el('p', null, x.es));
      fila.appendChild(cab);
      var campos = el('div', 'idiomas-admin__campos');
      ['gl', 'en'].forEach(function (i) {
        var id = 'adm-idioma-' + i + '-' + n;
        var largo = x.es.length > 70 || x.es.indexOf('\n') !== -1;
        var c = el('div', 'campo' + (valor(i, x.es) ? '' : ' idiomas-admin__falta'));
        var l = el('label', null, NOMBRE_IDIOMA[i]); l.htmlFor = id;
        var e = el(largo ? 'textarea' : 'input'); e.id = id;
        if (!largo) e.type = 'text';
        e.value = valor(i, x.es);
        e.lang = i;
        e.setAttribute('translate', 'no');
        e.maxLength = 1200;
        e.placeholder = 'Sin traducir: sale en castellano';
        e.addEventListener('input', function () {
          var v = String(e.value || '').replace(/\r\n?/g, '\n').trim();
          if (!v || v === memoriaIdiomas[i][x.es]) delete b[i][x.es]; else b[i][x.es] = v;
          c.classList.toggle('idiomas-admin__falta', !v && !memoriaIdiomas[i][x.es]);
          marcar();
        });
        c.appendChild(l); c.appendChild(e);
        campos.appendChild(c);
      });
      fila.appendChild(campos);
      seccion.appendChild(fila);
    });
  }

  /* Pestaña: carta y precios */
  /* Interruptor «Carta en su propia página»: se guarda al momento, como el del club o las reseñas */
  function bloqueCartaAparte() {
    var si = cartaAparte();
    var bloque = el('section', 'club-admin__estado' + (si ? ' es-activo' : ''));
    bloque.id = 'carta-aparte-estado';
    var interruptor = el('label', 'interruptor');
    var ch = el('input');
    ch.type = 'checkbox';
    ch.id = 'carta-aparte';
    ch.setAttribute('role', 'switch');
    ch.checked = si;
    interruptor.appendChild(ch);
    interruptor.appendChild(el('span', 'interruptor__pista'));
    interruptor.appendChild(el('span', 'interruptor__texto', 'Carta en su propia página'));
    bloque.appendChild(interruptor);
    var explica = el('p', 'club-admin__estado-texto');
    bloque.appendChild(explica);
    var fila = el('div', 'acciones-mini');
    var abrirCarta = el('a', 'boton boton--borde boton--mini', 'Ver la página de la carta ↗');
    abrirCarta.href = '/carta'; abrirCarta.target = '_blank'; abrirCarta.rel = 'noopener';
    fila.appendChild(abrirCarta);
    bloque.appendChild(fila);
    var aviso = el('p', 'admin__estado carta-admin__aviso');
    aviso.setAttribute('aria-live', 'polite');
    bloque.appendChild(aviso);
    function textoEstado(v) {
      explica.textContent = v
        ? 'La carta no sale en la página de inicio: los botones «Carta» y «Ver la carta» abren su propia página (' + location.host + '/carta).'
        : 'La carta sale en la página de inicio. Su propia página (' + location.host + '/carta) también funciona: va bien para un QR en las mesas.';
      bloque.classList.toggle('es-activo', v);
    }
    textoEstado(si);
    ch.addEventListener('change', function () {
      var quiere = ch.checked;
      ch.disabled = true;
      aviso.textContent = '';
      aviso.classList.remove('es-error');
      api('POST', '/api/carta/aparte', { aparte: quiere }).then(function (r) {
        estado.datos = Object.assign({}, estado.datos, { cartaAparte: r.cartaAparte });
        if (borradores.datos) borradores.datos.cartaAparte = r.cartaAparte;
        textoEstado(r.cartaAparte);
        aplicarCartaAparte();
        aviso.textContent = r.cartaAparte ? 'Hecho: la carta ya no sale en la página de inicio.' : 'Hecho: la carta vuelve a salir en la página de inicio.';
      }).catch(function (err) {
        ch.checked = !quiere;
        if (!sesionCaducada(err)) { aviso.textContent = err.message; aviso.classList.add('es-error'); }
      }).then(function () { ch.disabled = false; });
    });
    return bloque;
  }

  function panelCarta() {
    var b = borrador('carta');
    cuerpo.appendChild(bloqueCartaAparte());
    cuerpo.appendChild(bloqueMes());
    cuerpo.appendChild(el('h3', 'carta-admin__titulo', 'Grupos y productos'));
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Organiza la carta en grupos (por ejemplo «Zumos» o «Repostería») y dentro de cada grupo cambia nombres, precios, descripciones, alérgenos y fotos. Los cambios se ven en la web en cuanto pulsas «Guardar cambios». Revisa bien los alérgenos de cada producto: es información que la ley obliga a dar. Para destacar un producto en las tarjetas de arriba de la carta, ponle la etiqueta «Favorito» (hasta 4). Cada producto puede llevar una foto (también las del móvil), un GIF o un vídeo corto: hasta ' + MAX_VIDEO_SEG + ' segundos y ' + MAX_VIDEO_MB + ' MB, se ve sin sonido y en bucle.'));
    if (!b.categorias.length) cuerpo.appendChild(el('p', 'estado-vacio', 'La carta no tiene grupos. Crea el primero con «+ Añadir grupo».'));
    b.categorias.forEach(function (cat, n) {
      var grupo = el('section', 'admin__grupo grupo-carta');
      var cab = el('div', 'grupo-carta__cabecera');
      var titulo = el('h3', null, texto(cat.nombre) || 'Grupo sin nombre');
      cab.appendChild(titulo);
      var acc = el('div', 'acciones-mini');
      var subir = botonMini('↑ Subir', function () { mover(n, -1); });
      subir.disabled = n === 0;
      subir.setAttribute('aria-label', 'Subir el grupo ' + (texto(cat.nombre) || (n + 1)));
      var bajar = botonMini('↓ Bajar', function () { mover(n, 1); });
      bajar.disabled = n === b.categorias.length - 1;
      bajar.setAttribute('aria-label', 'Bajar el grupo ' + (texto(cat.nombre) || (n + 1)));
      acc.appendChild(subir);
      acc.appendChild(bajar);
      var cuantos = b.productos.filter(function (p) { return p.cat === cat.id; }).length;
      acc.appendChild(botonBorrar(cuantos === 1 ? 'Borrar grupo y su producto' : cuantos ? 'Borrar grupo y sus ' + cuantos + ' productos' : 'Borrar grupo', function () {
        b.categorias.splice(n, 1);
        b.productos = b.productos.filter(function (p) { return p.cat !== cat.id; });
        marcar();
        pintarPanel();
      }));
      cab.appendChild(acc);
      grupo.appendChild(cab);

      var datosGrupo = el('div', 'grupo-carta__datos');
      var fila = el('div', 'fila-2 fila-2--ancha');
      fila.appendChild(campoTexto('adm-grupo-nombre-' + cat.id, 'Nombre del grupo', cat.nombre, function (v) {
        cat.nombre = v;
        titulo.textContent = texto(v) || 'Grupo sin nombre';
        botonAnadir.textContent = textoAnadir();
      }, { maxlength: '40', placeholder: 'Zumos y batidos' }));
      fila.appendChild(campoTexto('adm-grupo-desc-' + cat.id, 'Frase debajo del nombre (opcional)', cat.desc, function (v) { cat.desc = v; }, { maxlength: '120', placeholder: 'Naturales y hechos al momento.' }));
      datosGrupo.appendChild(fila);
      datosGrupo.appendChild(selectorIcono(cat, 'adm-grupo-icono-' + cat.id, 'Dibujo del grupo'));
      grupo.appendChild(datosGrupo);

      var lista = el('div', 'admin__lista admin__lista--productos');
      var deCat = b.productos.filter(function (p) { return p.cat === cat.id; });
      if (!deCat.length) lista.appendChild(el('p', 'estado-vacio', 'Sin productos todavía.'));
      deCat.forEach(function (p) { lista.appendChild(tarjetaProducto(b, p)); });
      grupo.appendChild(lista);
      function textoAnadir() { return texto(cat.nombre) ? '+ Añadir producto a «' + texto(cat.nombre) + '»' : '+ Añadir producto'; }
      var botonAnadir = botonMini(textoAnadir(), function () {
        var nuevo = { id: 'p' + Date.now().toString(36), cat: cat.id, nombre: '', precio: '', desc: '', icono: cat.icono, etiquetas: [], alergenos: [], foto: null };
        b.productos.push(nuevo);
        marcar();
        pintarPanel();
        var campo = $('adm-nombre-' + nuevo.id);
        if (campo) enfocarEnPanel(campo);
      });
      grupo.appendChild(botonAnadir);
      cuerpo.appendChild(grupo);
    });

    var nuevoGrupo = el('div', 'grupo-carta__nuevo');
    var botonGrupo = el('button', 'boton boton--lleno boton--peque', '+ Añadir grupo');
    botonGrupo.type = 'button';
    botonGrupo.disabled = b.categorias.length >= MAX_GRUPOS;
    botonGrupo.addEventListener('click', function () {
      var cat = { id: 'c' + Date.now().toString(36), nombre: '', desc: '', icono: 'taza' };
      b.categorias.push(cat);
      marcar();
      pintarPanel();
      var campo = $('adm-grupo-nombre-' + cat.id);
      if (campo) enfocarEnPanel(campo);
    });
    nuevoGrupo.appendChild(botonGrupo);
    nuevoGrupo.appendChild(el('p', 'admin__ayuda', b.categorias.length >= MAX_GRUPOS ? 'Has llegado al máximo de ' + MAX_GRUPOS + ' grupos.' : 'Cada grupo sale como una caja de la carta, en este mismo orden.'));
    cuerpo.appendChild(nuevoGrupo);

    function mover(n, paso) {
      var destino = n + paso;
      if (destino < 0 || destino >= b.categorias.length) return;
      var g = b.categorias.splice(n, 1)[0];
      b.categorias.splice(destino, 0, g);
      marcar();
      pintarPanel();
    }
  }
  /* Dibujos para elegir (grupos de la carta y destacados del mes escritos a mano) */
  function selectorIcono(cat, prefijo, leyenda, alElegir) {
    var fs = el('fieldset', 'iconos-admin');
    fs.appendChild(el('legend', null, leyenda));
    var lista = el('div', 'iconos-admin__lista');
    ICONOS.forEach(function (ic) {
      var id = prefijo + '-' + ic.id;
      var inp = el('input', 'oculto');
      inp.type = 'radio';
      inp.name = prefijo;
      inp.id = id;
      inp.checked = (cat.icono || 'taza') === ic.id;
      inp.addEventListener('change', function () { if (inp.checked) { cat.icono = ic.id; marcar(); if (alElegir) alElegir(ic.id); } });
      var lab = el('label', 'icono-chip');
      lab.htmlFor = id;
      lab.title = ic.nombre;
      lab.appendChild(svgUso(ic.id));
      lab.appendChild(el('span', 'solo-lector', ic.nombre));
      lista.appendChild(inp);
      lista.appendChild(lab);
    });
    fs.appendChild(lista);
    return fs;
  }
  function tarjetaProducto(b, p) {
    var t = el('div', 'tarjeta-admin');
    var mini = el('div', 'tarjeta-admin__mini');
    if (p.foto) { var im = crearMedio(p.foto, ''); if (im.tagName === 'VIDEO') { im.autoplay = false; im.preload = 'metadata'; } mini.appendChild(im); }
    else mini.appendChild(svgUso(p.icono || 'taza'));
    t.appendChild(mini);

    var campos = el('div', 'tarjeta-admin__campos');
    var fila = el('div', 'fila-2');
    fila.appendChild(campoTexto('adm-nombre-' + p.id, 'Nombre', p.nombre, function (v) { p.nombre = v; }));
    fila.appendChild(campoTexto('adm-precio-' + p.id, 'Precio (€)', p.precio, function (v) { p.precio = v; }, { inputmode: 'decimal', placeholder: '2,50' }));
    campos.appendChild(fila);
    campos.appendChild(campoArea('adm-desc-' + p.id, 'Descripción', p.desc, function (v) { p.desc = v; }));
    if (b.categorias.length > 1) {
      var campoGrupo = el('div', 'campo');
      var lg = el('label', null, 'Grupo'); lg.htmlFor = 'adm-cat-' + p.id;
      var sel = el('select'); sel.id = 'adm-cat-' + p.id;
      b.categorias.forEach(function (c) {
        var o = el('option', null, texto(c.nombre) || 'Grupo sin nombre');
        o.value = c.id;
        if (c.id === p.cat) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () { p.cat = sel.value; marcar(); pintarPanel(); });
      campoGrupo.appendChild(lg); campoGrupo.appendChild(sel);
      campos.appendChild(campoGrupo);
    }
    campos.appendChild(campoTexto('adm-etiq-' + p.id, 'Etiquetas (separadas por comas)', (p.etiquetas || []).join(', '), function (v) {
      p.etiquetas = v.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }, { placeholder: 'Caliente, Con leche' }));

    var grupoAl = el('fieldset', 'alergenos-admin');
    grupoAl.appendChild(el('legend', null, 'Alérgenos'));
    var listaAl = el('div', 'alergenos-admin__lista');
    ALERGENOS.forEach(function (a) {
      var idAl = 'adm-al-' + p.id + '-' + a.id;
      var inp = el('input', 'oculto');
      inp.type = 'checkbox';
      inp.id = idAl;
      inp.checked = (p.alergenos || []).indexOf(a.id) !== -1;
      inp.addEventListener('change', function () {
        var actuales = (p.alergenos || []).filter(function (x) { return x !== a.id; });
        if (inp.checked) actuales.push(a.id);
        p.alergenos = ALERGENOS.map(function (x) { return x.id; }).filter(function (x) { return actuales.indexOf(x) !== -1; });
        marcar();
      });
      var lab = el('label', 'alergeno-chip');
      lab.htmlFor = idAl;
      lab.appendChild(svgAlergeno(a.id));
      lab.appendChild(el('span', null, a.nombre));
      listaAl.appendChild(inp);
      listaAl.appendChild(lab);
    });
    grupoAl.appendChild(listaAl);
    campos.appendChild(grupoAl);

    var acc = el('div', 'acciones-mini');
    acc.appendChild(botonFoto('adm-foto-' + p.id, p.foto ? 'Cambiar foto o vídeo' : 'Subir foto o vídeo', function (f) {
      subirFoto(f, function (idFoto) { p.foto = idFoto; }, true);
    }, true));
    if (p.foto) acc.appendChild(botonMini(esVideo(p.foto) ? 'Quitar vídeo' : 'Quitar foto', function () { p.foto = null; marcar(); pintarPanel(); }));
    acc.appendChild(botonBorrar('Eliminar producto', function () {
      b.productos = b.productos.filter(function (x) { return x !== p; });
      marcar();
      pintarPanel();
    }));
    campos.appendChild(acc);
    t.appendChild(campos);
    return t;
  }

  /* Interruptor que se guarda al momento (como el del club o el de las reseñas) */
  function interruptorAlMomento(o) {
    var bloque = el('section', 'club-admin__estado' + (o.activo ? ' es-activo' : ''));
    var interruptor = el('label', 'interruptor');
    var ch = el('input');
    ch.type = 'checkbox';
    ch.id = o.id;
    ch.setAttribute('role', 'switch');
    ch.checked = o.activo;
    interruptor.appendChild(ch);
    interruptor.appendChild(el('span', 'interruptor__pista'));
    interruptor.appendChild(el('span', 'interruptor__texto', o.texto));
    bloque.appendChild(interruptor);
    var explica = el('p', 'club-admin__estado-texto');
    bloque.appendChild(explica);
    var aviso = el('p', 'admin__estado carta-admin__aviso');
    aviso.setAttribute('aria-live', 'polite');
    bloque.appendChild(aviso);
    function poner(si) {
      explica.textContent = o.explicar(si);
      bloque.classList.toggle('es-activo', si);
    }
    poner(o.activo);
    ch.addEventListener('change', function () {
      var quiere = ch.checked;
      ch.disabled = true;
      aviso.textContent = '';
      aviso.classList.remove('es-error');
      api('POST', o.ruta, { activo: quiere }).then(function (r) {
        var valor = r[o.clave];
        var cambio = {};
        cambio[o.clave] = valor;
        estado.datos = Object.assign({}, estado.datos, cambio);
        if (borradores.datos) borradores.datos[o.clave] = Object.assign({}, borradores.datos[o.clave], { activo: valor.activo });
        poner(valor.activo);
        if (o.alCambiar) o.alCambiar(valor.activo);
        aviso.textContent = o.avisoOk(valor.activo);
      }).catch(function (err) {
        ch.checked = !quiere;
        if (!sesionCaducada(err)) { aviso.textContent = err.message; aviso.classList.add('es-error'); }
      }).then(function () { ch.disabled = false; });
    });
    return bloque;
  }

  /* Pestaña: lo mejor del mes */
  var ETIQUETAS_MES = ['Café del mes', 'Dulce del mes', 'Desayuno del mes', 'Bebida del mes'];
  var MAX_MES = 3;
  function bloqueMes() {
    var b = borrador('mes');
    var g = el('section', 'admin__grupo mes-admin__bloque');
    g.id = 'mes-admin';
    g.appendChild(el('h3', null, 'Lo mejor del mes'));
    g.appendChild(interruptorAlMomento({
      id: 'mes-activo',
      texto: '«Lo mejor del mes» en la carta',
      activo: mesActivo(),
      ruta: '/api/mes/activo',
      clave: 'mes',
      explicar: function (si) {
        return si ? 'Sale arriba de la carta, antes de los favoritos (también en la página de la carta, si la tienes aparte).'
          : 'No sale en la carta. Lo que tengas aquí se guarda para cuando lo vuelvas a activar.';
      },
      avisoOk: function (si) { return si ? 'Hecho: ya se ve en la web.' : 'Hecho: ya no sale en la web.'; },
      alCambiar: function () { pintarMes(); pintarCarta(); }
    }));
    g.appendChild(el('p', 'admin__ayuda', 'Elige hasta ' + MAX_MES + ' cosas para destacar este mes: un café, un dulce, un desayuno… Puede ser un producto de la carta (sale con su foto, su precio y sus alérgenos, y se puede pedir para llevar) o algo escrito a mano. El sello con el nombre del mes cambia solo. Los títulos de este bloque se cambian en «Textos».'));
    var sugerencias = el('datalist');
    sugerencias.id = 'mes-etiquetas';
    ETIQUETAS_MES.forEach(function (t) { var o = el('option'); o.value = t; sugerencias.appendChild(o); });
    g.appendChild(sugerencias);
    if (!b.items.length) g.appendChild(el('p', 'estado-vacio', 'No hay nada destacado. Añade el primero con «+ Añadir destacado».'));
    b.items.forEach(function (x, n) { g.appendChild(tarjetaMesAdmin(b, x, n)); });
    var nuevo = el('div', 'grupo-carta__nuevo');
    var boton = el('button', 'boton boton--lleno boton--peque', '+ Añadir destacado');
    boton.type = 'button';
    boton.disabled = b.items.length >= MAX_MES;
    boton.addEventListener('click', function () {
      var usadas = b.items.map(function (x) { return x.etiqueta; });
      var etiqueta = ETIQUETAS_MES.filter(function (t) { return usadas.indexOf(t) === -1; })[0] || 'Del mes';
      var x = { id: 'm' + Date.now().toString(36), etiqueta: etiqueta, producto: null, nombre: '', precio: '', icono: 'taza', desc: '', foto: null };
      b.items.push(x);
      marcar();
      pintarPanel();
      var campo = $('adm-mes-producto-' + x.id);
      if (campo) enfocarEnPanel(campo);
    });
    nuevo.appendChild(boton);
    nuevo.appendChild(el('p', 'admin__ayuda', b.items.length >= MAX_MES ? 'Has llegado al máximo de ' + MAX_MES + ' destacados.' : 'Con uno solo, sale en grande; con dos o tres, en fila.'));
    g.appendChild(nuevo);
    return g;
  }
  function tarjetaMesAdmin(b, x, n) {
    var g = el('section', 'admin__grupo grupo-carta mes-admin');
    var cab = el('div', 'grupo-carta__cabecera');
    var titulo = el('h3', null, texto(x.etiqueta) || 'Destacado ' + (n + 1));
    cab.appendChild(titulo);
    var acc = el('div', 'acciones-mini');
    function mover(paso) {
      var destino = n + paso;
      if (destino < 0 || destino >= b.items.length) return;
      b.items.splice(destino, 0, b.items.splice(n, 1)[0]);
      marcar();
      pintarPanel();
    }
    var subir = botonMini('↑ Subir', function () { mover(-1); });
    subir.disabled = n === 0;
    var bajar = botonMini('↓ Bajar', function () { mover(1); });
    bajar.disabled = n === b.items.length - 1;
    acc.appendChild(subir);
    acc.appendChild(bajar);
    acc.appendChild(botonBorrar('Quitar', function () { b.items.splice(n, 1); marcar(); pintarPanel(); }));
    cab.appendChild(acc);
    g.appendChild(cab);

    var p = productoPorId(x.producto);
    var t = el('div', 'tarjeta-admin');
    var mini = el('div', 'tarjeta-admin__mini');
    var foto = x.foto || (p && p.foto);
    if (foto) { var im = crearMedio(foto, ''); if (im.tagName === 'VIDEO') { im.autoplay = false; im.preload = 'metadata'; } mini.appendChild(im); }
    else mini.appendChild(svgUso(p ? (p.icono || 'taza') : (x.icono || 'taza')));
    t.appendChild(mini);

    var campos = el('div', 'tarjeta-admin__campos');
    var fila = el('div', 'fila-2 fila-2--mes');
    fila.appendChild(campoTexto('adm-mes-etiqueta-' + x.id, 'Etiqueta', x.etiqueta, function (v) {
      x.etiqueta = v;
      titulo.textContent = texto(v) || 'Destacado ' + (n + 1);
    }, { maxlength: '40', placeholder: 'Café del mes', list: 'mes-etiquetas', autocomplete: 'off' }));
    var cSel = el('div', 'campo');
    var lSel = el('label', null, 'Producto');
    lSel.htmlFor = 'adm-mes-producto-' + x.id;
    var sel = el('select');
    sel.id = 'adm-mes-producto-' + x.id;
    var mano = el('option', null, '— Escribirlo a mano —');
    mano.value = '';
    sel.appendChild(mano);
    categorias().forEach(function (c) {
      var og = el('optgroup');
      og.label = c.nombre;
      productos().forEach(function (q) {
        if (q.cat !== c.id) return;
        var o = el('option', null, q.nombre + ' · ' + precioBonito(q.precio));
        o.value = q.id;
        if (q.id === x.producto) o.selected = true;
        og.appendChild(o);
      });
      if (og.children.length) sel.appendChild(og);
    });
    if (x.producto && !p) { var perdido = el('option', null, '(Ya no está en la carta)'); perdido.value = x.producto; perdido.selected = true; sel.appendChild(perdido); }
    sel.addEventListener('change', function () {
      x.producto = sel.value || null;
      if (x.producto) { x.nombre = ''; x.precio = ''; }
      marcar();
      pintarPanel();
    });
    cSel.appendChild(lSel);
    cSel.appendChild(sel);
    fila.appendChild(cSel);
    campos.appendChild(fila);

    if (x.producto && !p) campos.appendChild(el('p', 'admin__alerta', 'Este producto ya no está en la carta. Elige otro o escríbelo a mano.'));
    if (p) {
      campos.appendChild(el('p', 'admin__ayuda', 'Sale con el nombre, el precio' + (p.foto ? ', la foto' : '') + ' y los alérgenos de la carta. Para cambiarlos, edita el producto más abajo, en su grupo.'));
    } else if (!x.producto) {
      var fila2 = el('div', 'fila-2');
      fila2.appendChild(campoTexto('adm-mes-nombre-' + x.id, 'Nombre', x.nombre, function (v) { x.nombre = v; }, { maxlength: '80', placeholder: 'Tarta de queso de la abuela' }));
      fila2.appendChild(campoTexto('adm-mes-precio-' + x.id, 'Precio (€, opcional)', x.precio, function (v) { x.precio = v; }, { inputmode: 'decimal', placeholder: '3,50' }));
      campos.appendChild(fila2);
      if (!x.foto) campos.appendChild(selectorIcono(x, 'adm-mes-icono-' + x.id, 'Dibujo (si no tiene foto)', function () { pintarPanel(); }));
    }
    campos.appendChild(campoArea('adm-mes-desc-' + x.id, p ? 'Por qué lo recomendáis (si lo dejas vacío, sale la descripción de la carta)' : 'Por qué lo recomendáis', x.desc, function (v) { x.desc = v; }));
    var accFoto = el('div', 'acciones-mini');
    accFoto.appendChild(botonFoto('adm-mes-foto-' + x.id, x.foto ? 'Cambiar foto o vídeo' : (p && p.foto ? 'Poner otra foto' : 'Subir foto o vídeo'), function (f) {
      subirFoto(f, function (idFoto) { x.foto = idFoto; }, true);
    }, true));
    if (x.foto) accFoto.appendChild(botonMini(p && p.foto ? 'Usar la foto de la carta' : (esVideo(x.foto) ? 'Quitar vídeo' : 'Quitar foto'), function () { x.foto = null; marcar(); pintarPanel(); }));
    campos.appendChild(accFoto);
    t.appendChild(campos);
    g.appendChild(t);
    return g;
  }

  /* Pestaña: fotos de la galería */
  function panelFotos() {
    var b = borrador('galeria');
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Sube una foto para cada hueco. La primera sale en grande. La galería aparece en la web en cuanto hay al menos una foto; los huecos sin foto no se muestran.'));
    var rejilla = el('div', 'admin__fotos');
    b.fotos.forEach(function (f, i) {
      var tarjeta = el('div', 'tarjeta-foto');
      var vista = el('div', 'tarjeta-foto__vista' + (f.foto ? ' con-foto' : ''));
      if (f.foto) { var im = el('img'); im.src = urlFoto(f.foto); im.alt = f.pie || ''; vista.appendChild(im); }
      else vista.appendChild(svgUso('camara'));
      tarjeta.appendChild(vista);
      tarjeta.appendChild(campoTexto('adm-pie-' + f.id, i === 0 ? 'Pie de foto (foto grande)' : 'Pie de foto', f.pie, function (v) { f.pie = v; }));
      var acc = el('div', 'acciones-mini');
      acc.appendChild(botonFoto('adm-galeria-' + f.id, f.foto ? 'Cambiar foto' : 'Subir foto', function (file) {
        subirFoto(file, function (idFoto) { f.foto = idFoto; });
      }));
      if (f.foto) acc.appendChild(botonMini('Quitar foto', function () { f.foto = null; marcar(); pintarPanel(); }));
      tarjeta.appendChild(acc);
      rejilla.appendChild(tarjeta);
    });
    cuerpo.appendChild(rejilla);
  }

  /* Pestaña: horarios */
  function panelHorarios() {
    var b = borrador('horario');
    var g1 = el('section', 'admin__grupo');
    g1.appendChild(el('h3', null, 'Horario de apertura'));
    g1.appendChild(el('p', 'admin__ayuda', 'Escribe el horario de cada día, por ejemplo «08:00 – 20:00» o «Cerrado». Los días vacíos no se muestran.'));
    var lista = el('div', 'admin__dias');
    b.dias.forEach(function (d) {
      var fila = el('div', 'admin__dia');
      var id = 'adm-dia-' + d.dia.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      var l = el('label', null, d.dia); l.htmlFor = id;
      var i = el('input'); i.id = id; i.type = 'text'; i.value = d.texto || ''; i.placeholder = '08:00 – 20:00';
      i.addEventListener('input', function () { d.texto = i.value; marcar(); });
      fila.appendChild(l); fila.appendChild(i);
      lista.appendChild(fila);
    });
    g1.appendChild(lista);
    cuerpo.appendChild(g1);

    var g2 = el('section', 'admin__grupo');
    g2.appendChild(el('h3', null, 'Horas para reservar mesa'));
    g2.appendChild(el('p', 'admin__ayuda', 'Escribe las horas separadas por comas, así: 08:30, 09:00, 09:30. Son las que aparecen al reservar.'));
    var campos = el('div', 'admin__campos');
    campos.appendChild(campoTexto('adm-manana', 'Mañana', b.manana.join(', '), function (v) { b.manana = partirHoras(v); }, { placeholder: '08:30, 09:00, 09:30' }));
    campos.appendChild(campoTexto('adm-tarde', 'Tarde', b.tarde.join(', '), function (v) { b.tarde = partirHoras(v); }, { placeholder: '16:30, 17:00, 17:30' }));
    g2.appendChild(campos);
    cuerpo.appendChild(g2);
  }
  function partirHoras(v) {
    return v.split(/[,;\s]+/).map(function (s) {
      s = s.trim().replace('.', ':').replace('h', '');
      if (/^\d:\d\d$/.test(s)) s = '0' + s;
      if (/^\d{1,2}$/.test(s)) s = (s.length === 1 ? '0' + s : s) + ':00';
      return s;
    }).filter(Boolean);
  }

  /* Ajustes → Portada: el vídeo de fondo. Se sube tal cual del móvil y el servidor lo prepara
     (lo recorta a 20 segundos, le quita el sonido y lo aligera). Se guarda solo al terminar. */
  var MAX_VIDEO_PORTADA_MB = 120;
  function grupoPortada(b) {
    var g = el('section', 'admin__grupo');
    g.appendChild(el('h3', null, 'Portada'));
    g.appendChild(el('p', 'admin__ayuda', 'El vídeo de fondo de la portada, en bucle y sin sonido. Súbelo tal cual del móvil: se usan los primeros 20 segundos y el servidor lo aligera para la web. Mejor un plano tranquilo (el vapor del café, unas manos sirviendo, el local con luz bonita). Si no hay vídeo, sale la primera foto de la Galería.'));
    var fila = el('div', 'portada-admin');
    [['video', 'poster', 'ancho', 'Para ordenador', 'En horizontal.'],
     ['videoMovil', 'posterMovil', 'movil', 'Para móvil (opcional)', 'En vertical. Si no hay, el móvil usa el de ordenador.']].forEach(function (c) {
      var hueco = el('div', 'portada-admin__hueco portada-admin__hueco--' + c[2]);
      hueco.appendChild(el('p', 'portada-admin__titulo', c[3]));
      hueco.appendChild(el('p', 'admin__ayuda', c[4]));
      var vista = el('div', 'portada-admin__vista');
      if (b.portada[c[0]]) {
        var v = el('video');
        v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
        v.setAttribute('playsinline', '');
        if (b.portada[c[1]]) v.poster = '/fotos/' + b.portada[c[1]];
        v.src = '/fotos/' + b.portada[c[0]];
        vista.appendChild(v);
      } else {
        vista.appendChild(el('span', null, 'Sin vídeo'));
      }
      hueco.appendChild(vista);
      var acciones = el('div', 'acciones-mini');
      var id = 'adm-portada-' + c[2];
      var input = el('input'); input.type = 'file'; input.id = id; input.accept = 'video/mp4,video/quicktime,video/webm,video/*'; input.className = 'oculto';
      input.addEventListener('change', function () {
        var f = input.files && input.files[0];
        input.value = '';
        if (f) subirVideoPortada(f, c[2]);
      });
      var subir = el('label', 'boton boton--borde boton--mini', b.portada[c[0]] ? 'Cambiar vídeo' : 'Subir vídeo');
      subir.setAttribute('for', id);
      acciones.appendChild(input);
      acciones.appendChild(subir);
      if (b.portada[c[0]]) {
        var quitar = el('button', 'boton boton--borde boton--mini', 'Quitar');
        quitar.type = 'button';
        quitar.addEventListener('click', function () {
          b.portada[c[0]] = null; b.portada[c[1]] = null;
          guardarPortada('Vídeo quitado de la portada.');
        });
        acciones.appendChild(quitar);
      }
      hueco.appendChild(acciones);
      fila.appendChild(hueco);
    });
    g.appendChild(fila);
    return g;
  }
  function subirVideoPortada(file, formato) {
    if (file.size > MAX_VIDEO_PORTADA_MB * 1048576) {
      mostrarEstado('El vídeo pesa ' + Math.round(file.size / 1048576) + ' MB y el máximo son ' + MAX_VIDEO_PORTADA_MB + ' MB. Grábalo en 1080p (no en 4K) o recórtalo.', true);
      return;
    }
    mostrarEstado('Subiendo el vídeo… 0 %');
    enviarArchivo(file, function (k) { mostrarEstado('Subiendo el vídeo… ' + Math.round(k * 100) + ' %'); }, '/api/portada/video?formato=' + formato)
      .then(function (r) {
        mostrarEstado('Preparando el vídeo para la web. Puede tardar uno o dos minutos; no cierres el panel.');
        return esperarVideo(r.trabajo);
      })
      .then(function (t) {
        var b = borrador('datos');
        if (formato === 'movil') { b.portada.videoMovil = t.video; b.portada.posterMovil = t.poster || null; }
        else { b.portada.video = t.video; b.portada.poster = t.poster || null; }
        var peso = t.mb ? ' (' + String(t.mb).replace('.', ',') + ' MB)' : '';
        return guardarPortada('Vídeo listo' + peso + '. Ya se ve en la portada.', t.aviso);
      })
      .catch(function (err) { if (!sesionCaducada(err)) mostrarEstado(err.message, true); });
  }
  function esperarVideo(id) {
    var inicio = Date.now();
    return new Promise(function (resolve, reject) {
      (function mirar() {
        api('GET', '/api/portada/trabajo/' + id).then(function (t) {
          if (t.estado === 'listo') return resolve(t);
          if (t.estado === 'error') return reject(new Error(t.error || 'No se ha podido preparar el vídeo.'));
          if (Date.now() - inicio > 20 * 60000) return reject(new Error('El vídeo está tardando demasiado. Prueba con uno más corto.'));
          setTimeout(mirar, 2500);
        }, reject);
      })();
    });
  }
  /* Guarda los Ajustes con la portada nueva (aunque mientras tanto se haya cambiado de pestaña) */
  function guardarPortada(mensaje, aviso) {
    var b = borrador('datos');
    sucio.datos = true;
    return api('PUT', '/api/contenido/datos', b).then(function (r) {
      estado.datos = r.datos;
      borradores.datos = normalizar('datos', clonar(r.datos));
      sucio.datos = false;
      var arriba = cuerpo.scrollTop;
      pintarPanel();
      cuerpo.scrollTop = arriba;
      pintarTodo();
      mostrarEstado(aviso ? aviso + ' ' + mensaje : mensaje, !!aviso);
    }).catch(function (err) { if (!sesionCaducada(err)) mostrarEstado(err.message, true); });
  }

  /* Pestaña: contacto */
  function panelDatos() {
    var b = borrador('datos');
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Estos datos salen en la sección de contacto y en el pie de la web. Deja un campo vacío para que aparezca «Por confirmar».'));
    var campos = el('div', 'admin__campos');
    campos.appendChild(campoTexto('adm-direccion', 'Dirección', b.direccion, function (v) { b.direccion = v; }, { autocomplete: 'off' }));
    campos.appendChild(campoTexto('adm-email', 'Email', b.email, function (v) { b.email = v; }, { inputmode: 'email', autocomplete: 'off' }));
    campos.appendChild(campoTexto('adm-telefono', 'Teléfono', b.telefono, function (v) { b.telefono = v; }, { inputmode: 'tel', autocomplete: 'off' }));
    campos.appendChild(campoTexto('adm-instagram', 'Instagram', b.instagram, function (v) { b.instagram = v; }, { placeholder: 'usuario', autocomplete: 'off' }));
    campos.appendChild(campoTexto('adm-whatsapp', 'WhatsApp', b.whatsapp, function (v) { b.whatsapp = v; }, { placeholder: '600 123 456', inputmode: 'tel', autocomplete: 'off' }));

    var casilla = el('label', 'casilla');
    var check = el('input'); check.type = 'checkbox'; check.id = 'adm-abrimos'; check.checked = b.abrimosPronto !== false;
    check.addEventListener('change', function () { b.abrimosPronto = check.checked; marcar(); });
    casilla.appendChild(check);
    casilla.appendChild(document.createTextNode('Mostrar el aviso «Abrimos pronto» en la portada'));
    campos.appendChild(casilla);
    cuerpo.appendChild(campos);

    cuerpo.appendChild(grupoPortada(b));

    var ga = el('section', 'admin__grupo');
    ga.appendChild(el('h3', null, 'Asistente de la web'));
    ga.appendChild(el('p', 'admin__ayuda', 'Un botón abajo a la derecha con un ayudante que responde al momento con la información de la web: horario, dirección, carta, alérgenos, reservas, pedidos y club, y que deja llamaros o escribiros por WhatsApp. No usa IA ni guarda lo que escribe la gente.'));
    var camposAs = el('div', 'admin__campos');
    var casillaAs = el('label', 'casilla');
    var checkAs = el('input'); checkAs.type = 'checkbox'; checkAs.id = 'adm-asistente'; checkAs.checked = b.asistente.activo !== false;
    checkAs.addEventListener('change', function () { b.asistente.activo = checkAs.checked; marcar(); });
    casillaAs.appendChild(checkAs);
    casillaAs.appendChild(document.createTextNode('Mostrar el asistente en la web'));
    camposAs.appendChild(casillaAs);
    camposAs.appendChild(campoTexto('adm-asistente-nombre', 'Nombre del asistente', b.asistente.nombre, function (v) { b.asistente.nombre = v; }, { maxlength: '20', placeholder: 'Soñito' }));
    ga.appendChild(camposAs);
    cuerpo.appendChild(ga);

    var gz = el('section', 'admin__grupo');
    gz.appendChild(el('h3', null, 'Zonas para reservar'));
    gz.appendChild(el('p', 'admin__ayuda', 'Salen en un mini plano al reservar mesa. Las de tipo «Terraza» se dibujan fuera del local. Desmarca una zona para que no se pueda elegir.'));
    var listaZonas = el('div', 'zonas-admin');
    b.zonas.forEach(function (z, n) {
      var fila = el('div', 'zona-admin');
      fila.appendChild(campoTexto('adm-zona-nombre-' + z.id, 'Nombre', z.nombre, function (v) { z.nombre = v; }, { maxlength: '30', placeholder: 'Terraza' }));
      var campoTipo = el('div', 'campo');
      var lt = el('label', null, 'Dibujo'); lt.htmlFor = 'adm-zona-tipo-' + z.id;
      var sel = el('select'); sel.id = 'adm-zona-tipo-' + z.id;
      TIPOS_ZONA.forEach(function (t) {
        var o = el('option', null, t.nombre); o.value = t.id;
        if (t.id === z.tipo) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () { z.tipo = sel.value; marcar(); });
      campoTipo.appendChild(lt); campoTipo.appendChild(sel);
      fila.appendChild(campoTipo);
      var lab = el('label', 'casilla');
      var ch = el('input'); ch.type = 'checkbox'; ch.id = 'adm-zona-activa-' + z.id; ch.checked = z.activa !== false;
      ch.addEventListener('change', function () { z.activa = ch.checked; marcar(); });
      lab.appendChild(ch); lab.appendChild(document.createTextNode('Se puede reservar'));
      fila.appendChild(lab);
      fila.appendChild(botonBorrar('Quitar zona', function () { b.zonas.splice(n, 1); marcar(); pintarPanel(); }));
      listaZonas.appendChild(fila);
    });
    gz.appendChild(listaZonas);
    var nuevaZona = botonMini('+ Añadir zona', function () {
      var z = { id: 'z' + Date.now().toString(36), nombre: '', tipo: 'mesas', activa: true };
      b.zonas.push(z);
      marcar();
      pintarPanel();
      var campo = $('adm-zona-nombre-' + z.id);
      if (campo) enfocarEnPanel(campo);
    });
    nuevaZona.disabled = b.zonas.length >= MAX_ZONAS;
    gz.appendChild(nuevaZona);
    cuerpo.appendChild(gz);

    var grupo = el('section', 'admin__grupo');
    grupo.appendChild(el('h3', null, 'Pedidos para llevar'));
    var camposLlevar = el('div', 'admin__campos');
    [['adm-llevar', 'paraLlevar', 'Aceptar pedidos para llevar (muestra la sección en la web)'],
     ['adm-domicilio', 'domicilio', 'Ofrecer entrega a domicilio']].forEach(function (c) {
      var lab = el('label', 'casilla');
      var ch = el('input'); ch.type = 'checkbox'; ch.id = c[0]; ch.checked = b[c[1]] !== false;
      ch.addEventListener('change', function () { b[c[1]] = ch.checked; marcar(); });
      lab.appendChild(ch);
      lab.appendChild(document.createTextNode(c[2]));
      camposLlevar.appendChild(lab);
    });
    grupo.appendChild(camposLlevar);
    cuerpo.appendChild(grupo);

    var gl = el('section', 'admin__grupo');
    gl.appendChild(el('h3', null, 'Datos legales'));
    var ayudaLegal = el('p', 'admin__ayuda');
    ayudaLegal.appendChild(document.createTextNode('Salen en el aviso legal y en la política de privacidad, que se abren desde el pie de la web. Si el domicilio o el email son los de arriba, déjalos vacíos. '));
    var verLegal = el('a', 'enlace', 'Ver los textos legales');
    verLegal.href = '/aviso-legal';
    verLegal.target = '_blank';
    verLegal.rel = 'noopener';
    ayudaLegal.appendChild(verLegal);
    gl.appendChild(ayudaLegal);
    if (!texto(b.legal.titular) || !texto(b.legal.nif)) {
      gl.appendChild(el('p', 'admin__alerta', 'Falta el titular o el NIF/CIF: la ley pide que salgan en el aviso legal de la web.'));
    }
    var camposLegal = el('div', 'admin__campos');
    var filaLegal = el('div', 'fila-2 fila-2--legal');
    filaLegal.appendChild(campoTexto('adm-legal-titular', 'Titular: nombre y apellidos o razón social', b.legal.titular, function (v) { b.legal.titular = v; }, { maxlength: '120', autocomplete: 'off' }));
    filaLegal.appendChild(campoTexto('adm-legal-nif', 'NIF o CIF', b.legal.nif, function (v) { b.legal.nif = v; }, { maxlength: '20', placeholder: 'Ej.: 12345678Z', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' }));
    camposLegal.appendChild(filaLegal);
    camposLegal.appendChild(campoTexto('adm-legal-domicilio', 'Domicilio del titular', b.legal.domicilio, function (v) { b.legal.domicilio = v; }, { maxlength: '200', placeholder: 'Si es distinto de la dirección del local', autocomplete: 'off' }));
    camposLegal.appendChild(campoTexto('adm-legal-email', 'Email para temas de privacidad', b.legal.email, function (v) { b.legal.email = v; }, { maxlength: '120', placeholder: 'Si es distinto del email de contacto', inputmode: 'email', autocomplete: 'off' }));
    camposLegal.appendChild(campoTexto('adm-legal-registro', 'Datos del Registro Mercantil (solo si es una sociedad)', b.legal.registro, function (v) { b.legal.registro = v; }, { maxlength: '200', placeholder: 'Registro Mercantil de …, tomo …, folio …, hoja …', autocomplete: 'off' }));
    gl.appendChild(camposLegal);
    cuerpo.appendChild(gl);
  }

  /* Pestaña: reservas recibidas */
  var fDiaLargo = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  var fRecibido = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function fechaBonita(iso) {
    var t = fDiaLargo.format(new Date(iso + 'T12:00:00'));
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function panelReservas() {
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Aquí llegan las reservas que se hacen desde la web. Borra las que ya estén atendidas o canceladas. Las de hace más de 90 días se borran solas.'));
    var cont = el('div', 'registros');
    cont.appendChild(el('p', 'estado-vacio', 'Cargando reservas…'));
    cuerpo.appendChild(cont);
    api('GET', '/api/reservas').then(function (r) {
      if (pestana !== 'reservas') return;
      cont.innerHTML = '';
      var proximas = r.reservas.filter(function (x) { return x.fecha >= r.hoy; });
      var pasadas = r.reservas.filter(function (x) { return x.fecha < r.hoy; }).reverse();
      ponerContador('reservas', proximas.length);
      if (!r.reservas.length) { cont.appendChild(el('p', 'estado-vacio', 'Todavía no hay reservas.')); return; }
      var g1 = el('section', 'admin__grupo');
      g1.appendChild(el('h3', null, 'Próximas (' + proximas.length + ')'));
      if (!proximas.length) g1.appendChild(el('p', 'estado-vacio', 'No hay reservas para los próximos días.'));
      proximas.forEach(function (x) { g1.appendChild(tarjetaReserva(x, false)); });
      cont.appendChild(g1);
      if (pasadas.length) {
        var g2 = el('section', 'admin__grupo');
        g2.appendChild(el('h3', null, 'Anteriores (' + pasadas.length + ')'));
        pasadas.forEach(function (x) { g2.appendChild(tarjetaReserva(x, true)); });
        cont.appendChild(g2);
      }
    }).catch(function (err) {
      if (sesionCaducada(err)) return;
      cont.innerHTML = '';
      cont.appendChild(el('p', 'estado-vacio', err.message));
    });
  }
  function tarjetaReserva(x, pasada) {
    var t = el('article', 'registro' + (pasada ? ' registro--pasada' : ''));
    var cab = el('div', 'registro__cabecera');
    cab.appendChild(el('p', 'registro__titulo', fechaBonita(x.fecha) + ' · ' + x.hora + ' · ' + (x.personas === 1 ? '1 persona' : x.personas + ' personas')));
    cab.appendChild(el('p', 'registro__meta', 'Recibida ' + fRecibido.format(new Date(x.creada))));
    t.appendChild(cab);
    var datos = el('p', 'registro__datos');
    var n = el('span'); n.appendChild(el('strong', null, x.nombre)); datos.appendChild(n);
    var tel = el('a', null, x.telefono); tel.href = 'tel:' + x.telefono.replace(/[^\d+]/g, ''); datos.appendChild(tel);
    t.appendChild(datos);
    if (x.zonaNombre) t.appendChild(el('p', 'registro__recogida', 'Zona: ' + x.zonaNombre));
    if (x.notas) t.appendChild(el('p', 'registro__texto', x.notas));
    var acc = el('div', 'acciones-mini');
    acc.appendChild(botonBorrar('Borrar reserva', function () {
      api('DELETE', '/api/reservas/' + x.id).then(function () { panelReservasDeNuevo(); })
        .catch(function (err) { if (!sesionCaducada(err)) mostrarEstado(err.message, true); });
    }));
    t.appendChild(acc);
    return t;
  }
  function panelReservasDeNuevo() { if (pestana === 'reservas') pintarPanel(); }

  /* Pestaña: mensajes de «Escríbenos» y candidaturas de «Trabaja con nosotros» (con su currículum) */
  var bandeja = { filtro: '' };
  var NOMBRE_CV = { pdf: 'PDF', doc: 'Word', docx: 'Word', odt: 'OpenDocument', jpg: 'Foto', png: 'Foto', webp: 'Foto' };
  function panelMensajes() {
    cuerpo.appendChild(interruptorAlMomento({
      id: 'empleo-activo',
      texto: '«Trabaja con nosotros» en la web',
      activo: empleoActivo(),
      ruta: '/api/empleo/activo',
      clave: 'empleo',
      explicar: function (si) {
        return si ? 'En «Escríbenos» se puede elegir «Trabaja con nosotros» y mandar el currículum. Las candidaturas llegan aquí.'
          : 'Nadie puede mandar su currículum desde la web. Las candidaturas que ya tienes se guardan.';
      },
      avisoOk: function (si) { return si ? 'Hecho: ya se pueden mandar candidaturas desde la web.' : 'Hecho: «Trabaja con nosotros» ya no sale en la web.'; },
      alCambiar: function () { pintarEmpleo(); }
    }));
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Aquí llegan los mensajes de «Escríbenos» y las candidaturas de «Trabaja con nosotros», con su currículum. Bórralos cuando estén atendidos. Los de hace más de un año se borran solos, con su currículum.'));
    var filtros = el('div', 'historial__filtros');
    filtros.setAttribute('role', 'group');
    filtros.setAttribute('aria-label', 'Ver');
    cuerpo.appendChild(filtros);
    var cont = el('div', 'registros');
    cont.appendChild(el('p', 'estado-vacio', 'Cargando mensajes…'));
    cuerpo.appendChild(cont);
    api('GET', '/api/mensajes').then(function (r) {
      if (pestana !== 'mensajes') return;
      cont.innerHTML = '';
      var todos = r.mensajes || [];
      var nEmpleo = todos.filter(function (m) { return m.tipo === 'empleo'; }).length;
      ponerContador('mensajes', todos.length);
      [['', 'Todos', todos.length], ['consulta', 'Consultas', todos.length - nEmpleo], ['empleo', 'Candidaturas', nEmpleo]].forEach(function (f) {
        var b = el('button', 'historial__filtro', f[1] + ' (' + f[2] + ')');
        b.type = 'button';
        b.setAttribute('aria-pressed', bandeja.filtro === f[0] ? 'true' : 'false');
        b.addEventListener('click', function () { bandeja.filtro = f[0]; pintarPanel(); });
        filtros.appendChild(b);
      });
      var visibles = todos.filter(function (m) {
        if (!bandeja.filtro) return true;
        return bandeja.filtro === 'empleo' ? m.tipo === 'empleo' : m.tipo !== 'empleo';
      });
      if (!todos.length) { cont.appendChild(el('p', 'estado-vacio', 'Todavía no hay mensajes.')); return; }
      if (!visibles.length) { cont.appendChild(el('p', 'estado-vacio', bandeja.filtro === 'empleo' ? 'Todavía no hay candidaturas.' : 'No hay consultas.')); return; }
      visibles.forEach(function (m) { cont.appendChild(m.tipo === 'empleo' ? tarjetaCandidatura(m) : tarjetaMensaje(m)); });
    }).catch(function (err) {
      if (sesionCaducada(err)) return;
      cont.innerHTML = '';
      cont.appendChild(el('p', 'estado-vacio', err.message));
    });
  }
  function borrarMensaje(m, textoBoton) {
    return botonBorrar(textoBoton, function () {
      api('DELETE', '/api/mensajes/' + m.id).then(function () { if (pestana === 'mensajes') pintarPanel(); })
        .catch(function (err) { if (!sesionCaducada(err)) mostrarEstado(err.message, true); });
    });
  }
  function tarjetaMensaje(m) {
    var t = el('article', 'registro');
    var cab = el('div', 'registro__cabecera');
    var titulo = el('p', 'registro__titulo');
    titulo.appendChild(el('span', 'etiqueta-tipo', 'Consulta'));
    titulo.appendChild(document.createTextNode(m.nombre));
    cab.appendChild(titulo);
    cab.appendChild(el('p', 'registro__meta', fRecibido.format(new Date(m.creado))));
    t.appendChild(cab);
    var datos = el('p', 'registro__datos');
    var mail = el('a', null, m.email); mail.href = 'mailto:' + m.email; datos.appendChild(mail);
    t.appendChild(datos);
    t.appendChild(el('p', 'registro__texto', m.mensaje));
    var acc = el('div', 'acciones-mini');
    acc.appendChild(borrarMensaje(m, 'Borrar mensaje'));
    t.appendChild(acc);
    return t;
  }
  function tarjetaCandidatura(m) {
    var t = el('article', 'registro registro--candidatura');
    var cab = el('div', 'registro__cabecera');
    var titulo = el('p', 'registro__titulo');
    titulo.appendChild(el('span', 'etiqueta-tipo etiqueta-tipo--empleo', 'Candidatura'));
    titulo.appendChild(document.createTextNode(m.nombre));
    cab.appendChild(titulo);
    cab.appendChild(el('p', 'registro__meta', fRecibido.format(new Date(m.creado))));
    t.appendChild(cab);
    var datos = el('p', 'registro__datos');
    var mail = el('a', null, m.email); mail.href = 'mailto:' + m.email; datos.appendChild(mail);
    if (m.telefono) { var tel = el('a', null, m.telefono); tel.href = 'tel:' + m.telefono.replace(/[^\d+]/g, ''); datos.appendChild(tel); }
    t.appendChild(datos);
    if (m.puesto) t.appendChild(el('p', 'registro__recogida', 'Le gustaría: ' + m.puesto));
    if (m.mensaje) t.appendChild(el('p', 'registro__texto', m.mensaje));
    if (m.cv) {
      var cv = el('div', 'cv-admin');
      cv.appendChild(svgUso('documento'));
      var info = el('div', 'cv-admin__info');
      info.appendChild(el('span', 'cv-admin__nombre', m.cv.nombre));
      info.appendChild(el('span', 'cv-admin__peso', (NOMBRE_CV[m.cv.tipo] || 'Archivo') + ' · ' + pesoBonito(m.cv.tamano || 0)));
      cv.appendChild(info);
      var botones = el('div', 'acciones-mini');
      var url = '/api/mensajes/' + m.id + '/cv';
      if (['pdf', 'jpg', 'png', 'webp'].indexOf(m.cv.tipo) !== -1) {
        var ver = el('a', 'boton boton--lleno boton--mini', 'Ver currículum');
        ver.href = url; ver.target = '_blank'; ver.rel = 'noopener';
        botones.appendChild(ver);
      }
      var bajar = el('a', 'boton boton--borde boton--mini', 'Descargar');
      bajar.href = url + '?descargar=1';
      bajar.setAttribute('download', m.cv.nombre);
      botones.appendChild(bajar);
      cv.appendChild(botones);
      t.appendChild(cv);
    } else {
      t.appendChild(el('p', 'registro__meta', 'Sin currículum adjunto'));
    }
    var acc = el('div', 'acciones-mini');
    var responder = el('a', 'boton boton--borde boton--mini', 'Responder por email');
    responder.href = 'mailto:' + m.email + '?subject=' + encodeURIComponent('Tu candidatura en SOÑO');
    acc.appendChild(responder);
    acc.appendChild(borrarMensaje(m, 'Borrar candidatura'));
    t.appendChild(acc);
    return t;
  }

  /* Pestaña: Reseñas
     Las nuevas llegan «por revisar» y no salen en la web hasta que se publican.
     Arriba, el interruptor para enseñar u ocultar la sección en la web. */
  var panelOpiniones = { filtro: 'pendiente', datos: null };
  var NOMBRE_ESTADO = { pendiente: 'Por revisar', publicada: 'Publicada', oculta: 'Oculta' };

  function avisoResenas(t, esError, esOk) {
    var a = $('resenas-aviso');
    if (!a) return;
    a.textContent = t || '';
    a.classList.toggle('es-error', !!esError);
    a.classList.toggle('es-ok', !!esOk && !esError);
  }

  function panelResenas() {
    var activo = resenasActivas();
    var bloque = el('section', 'club-admin__estado' + (activo ? ' es-activo' : ''));
    var interruptor = el('label', 'interruptor');
    var ch = el('input');
    ch.type = 'checkbox';
    ch.id = 'resenas-activo';
    ch.setAttribute('role', 'switch');
    ch.checked = activo;
    interruptor.appendChild(ch);
    interruptor.appendChild(el('span', 'interruptor__pista'));
    interruptor.appendChild(el('span', 'interruptor__texto', 'Reseñas activas en la web'));
    bloque.appendChild(interruptor);
    var explica = el('p', 'club-admin__estado-texto');
    bloque.appendChild(explica);
    function textoEstado(si) {
      explica.textContent = si
        ? 'La web muestra las reseñas publicadas y deja escribir nuevas.'
        : 'La sección de reseñas no sale en la web y nadie puede escribir una. Las que ya hay se guardan.';
      bloque.classList.toggle('es-activo', si);
    }
    textoEstado(activo);
    ch.addEventListener('change', function () {
      var quiere = ch.checked;
      ch.disabled = true;
      api('POST', '/api/resenas/activo', { activo: quiere }).then(function (r) {
        estado.datos.resenas = r.resenas;
        if (borradores.datos) borradores.datos.resenas = Object.assign({}, borradores.datos.resenas, { activo: r.resenas.activo });
        textoEstado(r.resenas.activo);
        cargarResenas();
        avisoResenas(r.resenas.activo ? 'Reseñas activadas: ya se ven en la web.' : 'Reseñas desactivadas: ya no salen en la web.', false, true);
      }).catch(function (err) {
        ch.checked = !quiere;
        if (!sesionCaducada(err)) avisoResenas(err.message, true);
      }).then(function () { ch.disabled = false; });
    });
    cuerpo.appendChild(bloque);

    cuerpo.appendChild(el('p', 'admin__ayuda', 'Las reseñas que escriben los clientes llegan aquí «por revisar» y no salen en la web hasta que pulsas «Publicar». Publica también las negativas si son respetuosas: es lo que da confianza, y así lo explica el aviso legal. Borra las que tengan insultos, datos de otras personas o publicidad. Puedes responder a cualquiera: la respuesta sale debajo.'));
    var pAviso = el('p', 'resenas-admin__aviso');
    pAviso.id = 'resenas-aviso';
    pAviso.setAttribute('aria-live', 'polite');
    cuerpo.appendChild(pAviso);
    var resumenEl = el('p', 'resenas-admin__resumen');
    resumenEl.id = 'resenas-resumen';
    cuerpo.appendChild(resumenEl);
    var filtros = el('div', 'historial__filtros');
    filtros.id = 'resenas-filtros';
    filtros.setAttribute('role', 'group');
    filtros.setAttribute('aria-label', 'Ver reseñas');
    cuerpo.appendChild(filtros);
    var lista = el('div', 'registros');
    lista.id = 'resenas-admin-lista';
    lista.appendChild(el('p', 'estado-vacio', 'Cargando reseñas…'));
    cuerpo.appendChild(lista);
    if (panelOpiniones.datos) pintarListaResenasAdmin();
    cargarResenasAdmin();
  }

  function cargarResenasAdmin() {
    return api('GET', '/api/resenas/todas').then(function (r) {
      panelOpiniones.datos = r;
      ponerContador('resenas', r.pendientes);
      if (pestana === 'resenas') pintarListaResenasAdmin();
    }).catch(function (err) {
      if (sesionCaducada(err)) return;
      var lista = $('resenas-admin-lista');
      if (lista && pestana === 'resenas') { lista.innerHTML = ''; lista.appendChild(el('p', 'estado-vacio', err.message)); }
    });
  }

  function pintarListaResenasAdmin() {
    var d = panelOpiniones.datos;
    var lista = $('resenas-admin-lista');
    if (!d || !lista) return;
    var cuenta = { pendiente: 0, publicada: 0, oculta: 0 };
    d.resenas.forEach(function (r) { cuenta[r.estado] = (cuenta[r.estado] || 0) + 1; });
    $('resenas-resumen').textContent = d.total
      ? 'Nota media en la web: ' + numeroBonito(d.media) + ' de 5, con ' + (d.total === 1 ? '1 reseña publicada.' : d.total + ' reseñas publicadas.')
      : 'Aún no hay ninguna reseña publicada en la web.';
    var filtros = $('resenas-filtros');
    filtros.innerHTML = '';
    [['pendiente', 'Por revisar'], ['publicada', 'Publicadas'], ['oculta', 'Ocultas'], ['', 'Todas']].forEach(function (f) {
      var n = f[0] ? cuenta[f[0]] : d.resenas.length;
      var b = el('button', 'historial__filtro', f[1] + ' (' + n + ')');
      b.type = 'button';
      b.setAttribute('aria-pressed', panelOpiniones.filtro === f[0] ? 'true' : 'false');
      b.addEventListener('click', function () { panelOpiniones.filtro = f[0]; pintarListaResenasAdmin(); });
      filtros.appendChild(b);
    });
    lista.innerHTML = '';
    var visibles = d.resenas.filter(function (r) { return !panelOpiniones.filtro || r.estado === panelOpiniones.filtro; });
    if (!visibles.length) {
      lista.appendChild(el('p', 'estado-vacio', panelOpiniones.filtro === 'pendiente' ? 'No hay reseñas por revisar.' : 'No hay reseñas en este apartado.'));
      return;
    }
    visibles.forEach(function (r) { lista.appendChild(tarjetaResenaAdmin(r)); });
  }

  function accionResena(r, datos, textoOk) {
    return api('POST', '/api/resenas/' + r.id, datos).then(function () {
      avisoResenas(textoOk, false, true);
      cargarResenasAdmin();
      cargarResenas();
    }).catch(function (err) {
      if (!sesionCaducada(err)) avisoResenas(err.message, true);
      if (pestana === 'resenas') pintarListaResenasAdmin();
    });
  }

  function tarjetaResenaAdmin(r) {
    var t = el('article', 'registro resena-admin resena-admin--' + r.estado);
    var cab = el('div', 'registro__cabecera');
    var titulo = el('p', 'registro__titulo');
    titulo.appendChild(el('span', 'etiqueta-tipo', NOMBRE_ESTADO[r.estado] || r.estado));
    titulo.appendChild(document.createTextNode(r.nombre));
    if (r.socio) titulo.appendChild(el('span', 'resena__socio', 'Socio del club'));
    cab.appendChild(titulo);
    cab.appendChild(el('p', 'registro__meta', fRecibido.format(new Date(r.creada))));
    t.appendChild(cab);
    var est = el('span', 'estrellas estrellas--peque');
    dibujarEstrellas(est, r.estrellas);
    t.appendChild(est);
    t.appendChild(el('p', 'registro__texto', r.texto));

    var zonaRespuesta = el('div', 'resena-admin__respuesta');
    function verRespuesta() {
      zonaRespuesta.innerHTML = '';
      if (!r.respuesta) return;
      var caja = el('div', 'resena__respuesta');
      caja.appendChild(el('p', 'meta', 'Vuestra respuesta'));
      caja.appendChild(el('p', null, r.respuesta));
      zonaRespuesta.appendChild(caja);
    }
    function editarRespuesta() {
      zonaRespuesta.innerHTML = '';
      var c = el('div', 'campo');
      var id = 'respuesta-' + r.id;
      var l = el('label', null, 'Respuesta de SOÑO (sale debajo de la reseña)');
      l.htmlFor = id;
      var area = el('textarea');
      area.id = id;
      area.maxLength = 600;
      area.value = r.respuesta || '';
      area.style.minHeight = '90px';
      c.appendChild(l);
      c.appendChild(area);
      zonaRespuesta.appendChild(c);
      var acc = el('div', 'acciones-mini');
      var g = el('button', 'boton boton--lleno boton--mini', 'Guardar respuesta');
      g.type = 'button';
      g.addEventListener('click', function () {
        g.disabled = true;
        accionResena(r, { respuesta: area.value }, area.value.trim() ? 'Respuesta guardada.' : 'Respuesta quitada.');
      });
      acc.appendChild(g);
      acc.appendChild(botonMini('Cancelar', verRespuesta));
      zonaRespuesta.appendChild(acc);
      area.focus();
    }
    verRespuesta();
    t.appendChild(zonaRespuesta);

    var acciones = el('div', 'acciones-mini');
    if (r.estado !== 'publicada') {
      var publicar = el('button', 'boton boton--lleno boton--mini', 'Publicar');
      publicar.type = 'button';
      publicar.addEventListener('click', function () {
        publicar.disabled = true;
        accionResena(r, { estado: 'publicada' }, 'Reseña de ' + r.nombre + ' publicada: ya se ve en la web.');
      });
      acciones.appendChild(publicar);
    } else {
      acciones.appendChild(botonMini('Ocultar', function () {
        accionResena(r, { estado: 'oculta' }, 'Reseña de ' + r.nombre + ' oculta: ya no sale en la web.');
      }));
    }
    acciones.appendChild(botonMini(r.respuesta ? 'Editar respuesta' : 'Responder', editarRespuesta));
    acciones.appendChild(botonBorrar('Borrar', function () {
      api('DELETE', '/api/resenas/' + r.id).then(function () {
        avisoResenas('Reseña borrada.', false, true);
        cargarResenasAdmin();
        cargarResenas();
      }).catch(function (err) { if (!sesionCaducada(err)) avisoResenas(err.message, true); });
    }));
    t.appendChild(acciones);
    return t;
  }

  /* Pestaña: Club SOÑO
     Para sellar: escanear el QR del socio con la cámara, escribir el código que sale
     debajo del QR o buscarlo en la lista. Lo que se hace queda en el historial del socio,
     con el nombre de quien atiende. */
  var club = { socios: [], ajustes: null, elegido: null, filtro: '', clave: '' };
  var escaner = { stream: null, activo: false, temporizador: null };

  function quienAtiende() { try { return localStorage.getItem('sono2-quien') || ''; } catch (e) { return ''; } }
  function guardarQuien(v) { try { localStorage.setItem('sono2-quien', v); } catch (e) { /* sin almacenamiento: no pasa nada */ } }
  function sinAcentos(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function avisoClub(t, esError, esOk) {
    var a = $('club-aviso');
    if (!a) return;
    a.textContent = t || '';
    a.classList.toggle('es-error', !!esError);
    a.classList.toggle('es-ok', !!esOk && !esError);
  }

  function panelClub() {
    var activo = ajustesClub().activo;
    var bloque = el('section', 'club-admin__estado' + (activo ? ' es-activo' : ''));
    bloque.id = 'club-estado';
    var interruptor = el('label', 'interruptor');
    var ch = el('input');
    ch.type = 'checkbox';
    ch.id = 'club-activo';
    ch.setAttribute('role', 'switch');
    ch.checked = activo;
    interruptor.appendChild(ch);
    interruptor.appendChild(el('span', 'interruptor__pista'));
    interruptor.appendChild(el('span', 'interruptor__texto', 'Club activo en la web'));
    bloque.appendChild(interruptor);
    var explica = el('p', 'club-admin__estado-texto');
    explica.id = 'club-estado-texto';
    bloque.appendChild(explica);
    function textoEstado(si) {
      explica.textContent = si
        ? 'La web muestra el club: los clientes pueden apuntarse y ver su tarjeta.'
        : 'El club no sale en la web y nadie puede apuntarse ni entrar. Los socios y sus sellos se guardan.';
      bloque.classList.toggle('es-activo', si);
    }
    textoEstado(activo);
    ch.addEventListener('change', function () {
      var quiere = ch.checked;
      ch.disabled = true;
      api('POST', '/api/club/activo', { activo: quiere }).then(function (r) {
        estado.datos.club = r.club;
        if (borradores.datos) borradores.datos.club = Object.assign({}, borradores.datos.club, { activo: r.club.activo });
        textoEstado(r.club.activo);
        pintarClub();
        avisoClub(r.club.activo ? 'Club activado: ya se ve en la web.' : 'Club desactivado: ya no sale en la web.', false, true);
      }).catch(function (err) {
        ch.checked = !quiere;
        if (!sesionCaducada(err)) avisoClub(err.message, true);
      }).then(function () { ch.disabled = false; });
    });
    var bloqueTarjeta = bloqueTarjetaClub();

    cuerpo.appendChild(el('p', 'admin__ayuda', 'Al escanear el QR de la tarjeta, el sello se pone solo. También puedes escribir el código que sale debajo del QR o buscar al socio en la lista y pulsar «+1 sello».'));

    var lector = el('section', 'admin__grupo club-admin__lector');
    var filaLector = el('div', 'club-admin__fila');
    var botonEscanear = el('button', 'boton boton--lleno', 'Escanear QR');
    botonEscanear.type = 'button';
    botonEscanear.id = 'club-escanear';
    botonEscanear.addEventListener('click', escanear);
    filaLector.appendChild(botonEscanear);
    var formCodigo = el('form', 'club-admin__codigo');
    formCodigo.noValidate = true;
    var lCodigo = el('label', 'solo-lector', 'Código de la tarjeta'); lCodigo.htmlFor = 'club-codigo';
    var iCodigo = el('input'); iCodigo.id = 'club-codigo'; iCodigo.type = 'text'; iCodigo.placeholder = 'Código: ABCD-2345';
    iCodigo.setAttribute('autocomplete', 'off'); iCodigo.setAttribute('autocapitalize', 'characters'); iCodigo.spellcheck = false;
    var bCodigo = el('button', 'boton boton--borde', 'Buscar'); bCodigo.type = 'submit';
    formCodigo.appendChild(lCodigo); formCodigo.appendChild(iCodigo); formCodigo.appendChild(bCodigo);
    formCodigo.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!iCodigo.value.trim()) { avisoClub('Escribe el código que sale debajo del QR.', true); iCodigo.focus(); return; }
      buscarCodigo(iCodigo.value);
    });
    filaLector.appendChild(formCodigo);
    lector.appendChild(filaLector);

    var camara = el('div', 'club-admin__camara');
    camara.id = 'club-camara';
    camara.hidden = true;
    var video = el('video');
    video.id = 'club-video';
    video.setAttribute('playsinline', '');
    video.muted = true;
    camara.appendChild(video);
    camara.appendChild(el('span', 'club-admin__marco'));
    var bCancelar = el('button', 'boton boton--borde boton--mini club-admin__cancelar', 'Cancelar');
    bCancelar.type = 'button';
    bCancelar.addEventListener('click', function () { pararEscaner(); avisoClub(''); });
    camara.appendChild(bCancelar);
    lector.appendChild(camara);

    var pAviso = el('p', 'admin__estado club-admin__aviso');
    pAviso.id = 'club-aviso';
    pAviso.setAttribute('aria-live', 'polite');
    lector.appendChild(pAviso);

    lector.appendChild(campoTextoSimple('club-quien', 'Quién atiende (sale en la tarjeta del socio)', quienAtiende(), guardarQuien, 'Marta'));
    cuerpo.appendChild(lector);

    var ficha = el('section', 'club-admin__ficha');
    ficha.id = 'club-ficha';
    ficha.hidden = true;
    cuerpo.appendChild(ficha);

    // Debajo del escáner: el interruptor del club y el premio y los sellos
    cuerpo.appendChild(bloque);
    cuerpo.appendChild(bloqueTarjeta);

    var gLista = el('section', 'admin__grupo');
    var cab = el('div', 'club-admin__cabeza-lista');
    var h = el('h3', null, 'Socios');
    h.id = 'club-titulo-lista';
    cab.appendChild(h);
    var lBuscar = el('label', 'solo-lector', 'Buscar socio'); lBuscar.htmlFor = 'club-buscar';
    var iBuscar = el('input', 'club-admin__buscar'); iBuscar.id = 'club-buscar'; iBuscar.type = 'search';
    iBuscar.placeholder = 'Buscar por nombre, email, teléfono o código';
    iBuscar.value = club.filtro;
    iBuscar.addEventListener('input', function () { club.filtro = iBuscar.value; pintarListaSocios(); });
    cab.appendChild(lBuscar); cab.appendChild(iBuscar);
    gLista.appendChild(cab);
    var lista = el('div', 'registros');
    lista.id = 'club-lista';
    lista.appendChild(el('p', 'estado-vacio', 'Cargando socios…'));
    gLista.appendChild(lista);
    cuerpo.appendChild(gLista);

    /* La configuración de la tarjeta en el móvil va al final: se toca poco */
    var estadoWallet = el('div', 'club-admin__wallet');
    estadoWallet.id = 'club-wallet';
    cuerpo.appendChild(estadoWallet);
    pintarEstadoWallet();

    if (club.elegido) pintarFicha();
    cargarSocios();
  }

  /* Premio y número de sellos de la tarjeta: se guardan con su propio botón */
  function bloqueTarjetaClub() {
    var c = ajustesClub();
    var g = el('section', 'admin__grupo club-admin__tarjeta');
    g.appendChild(el('h3', null, 'Tarjeta de sellos'));
    g.appendChild(el('p', 'admin__ayuda', 'Cada desayuno es un sello; al completar la tarjeta, el socio tiene el premio. Si cambias el premio o los sellos, las tarjetas de los socios se actualizan solas (también en Apple Wallet y Google Wallet).'));
    var form = el('form', 'club-admin__tarjeta-form');
    form.noValidate = true;
    var fila = el('div', 'fila-2');
    var cPremio = el('div', 'campo');
    var lPremio = el('label', null, 'Premio al completar la tarjeta'); lPremio.htmlFor = 'club-premio-panel';
    var iPremio = el('input'); iPremio.id = 'club-premio-panel'; iPremio.type = 'text'; iPremio.maxLength = 60;
    iPremio.placeholder = 'un desayuno gratis'; iPremio.value = c.premio;
    cPremio.appendChild(lPremio); cPremio.appendChild(iPremio);
    var cSellos = el('div', 'campo');
    var lSellos = el('label', null, 'Sellos de la tarjeta'); lSellos.htmlFor = 'club-sellos-panel';
    var iSellos = el('input'); iSellos.id = 'club-sellos-panel'; iSellos.type = 'text'; iSellos.inputMode = 'numeric';
    iSellos.placeholder = '10'; iSellos.value = String(c.sellos);
    cSellos.appendChild(lSellos); cSellos.appendChild(iSellos);
    fila.appendChild(cPremio); fila.appendChild(cSellos);
    form.appendChild(fila);
    var pie = el('div', 'club-admin__tarjeta-pie');
    var bGuardar = el('button', 'boton boton--lleno boton--mini', 'Guardar premio y sellos');
    bGuardar.type = 'submit';
    bGuardar.disabled = true;
    var aviso = el('p', 'admin__estado club-admin__tarjeta-aviso');
    aviso.setAttribute('aria-live', 'polite');
    pie.appendChild(bGuardar); pie.appendChild(aviso);
    form.appendChild(pie);
    function cambiado() {
      var a = ajustesClub();
      return iPremio.value.trim() !== a.premio || iSellos.value.trim() !== String(a.sellos);
    }
    [iPremio, iSellos].forEach(function (i) {
      i.addEventListener('input', function () {
        bGuardar.disabled = !cambiado();
        aviso.textContent = cambiado() ? 'Sin guardar.' : '';
        aviso.classList.remove('es-error', 'es-ok');
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var sellos = Number(iSellos.value.trim());
      if (!Number.isInteger(sellos) || sellos < 3 || sellos > 20) {
        aviso.textContent = 'Los sellos para conseguir el premio van de 3 a 20.';
        aviso.classList.add('es-error');
        iSellos.focus();
        return;
      }
      bGuardar.disabled = true;
      aviso.textContent = 'Guardando…';
      aviso.classList.remove('es-error', 'es-ok');
      api('POST', '/api/club/ajustes', { premio: iPremio.value.trim(), sellos: sellos }).then(function (r) {
        estado.datos = Object.assign({}, estado.datos, { club: r.club });
        if (borradores.datos) borradores.datos.club = Object.assign({}, r.club);
        club.ajustes = r.club;
        iPremio.value = r.club.premio;
        iSellos.value = String(r.club.sellos);
        pintarClub();
        pintarListaSocios();
        aviso.textContent = 'Guardado. Ya se ve en la web y en las tarjetas de los socios.';
        aviso.classList.add('es-ok');
      }).catch(function (err) {
        bGuardar.disabled = false;
        if (!sesionCaducada(err)) { aviso.textContent = err.message; aviso.classList.add('es-error'); }
      });
    });
    g.appendChild(form);
    return g;
  }

  /* Campo de texto que no marca «cambios sin guardar» (se guarda en este dispositivo) */
  function campoTextoSimple(id, etiqueta, valor, alCambiar, ejemplo) {
    var c = el('div', 'campo club-admin__quien');
    var l = el('label', null, etiqueta); l.htmlFor = id;
    var i = el('input'); i.id = id; i.type = 'text'; i.value = valor || ''; i.maxLength = 30; i.placeholder = ejemplo || '';
    i.setAttribute('autocomplete', 'off');
    i.addEventListener('input', function () { alCambiar(i.value.trim()); });
    c.appendChild(l); c.appendChild(i);
    return c;
  }

  /* Tarjeta en el móvil: estado de Apple Wallet y Google Wallet, y los pasos para configurarlas desde aquí */
  var walletUi = { abierto: {}, aviso: {}, issuer: '', email: '', cuenta: null, cuentaNombre: '', ocupado: false };

  function enlaceFuera(texto, url) {
    var a = el('a', 'boton boton--borde boton--mini', texto + ' ↗');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    return a;
  }
  function avisoWallet(cual, t, esError, esOk) {
    walletUi.aviso[cual] = t ? { t: t, error: !!esError, ok: !!esOk } : null;
    var p = $('wallet-aviso-' + cual);
    if (!p) return;
    p.textContent = t || '';
    p.classList.toggle('es-error', !!esError);
    p.classList.toggle('es-ok', !!esOk && !esError);
  }
  function walletOcupado(si) {
    walletUi.ocupado = si;
    document.querySelectorAll('#club-wallet button, #club-wallet input').forEach(function (b) { b.disabled = si; });
  }
  function ponerWallet(r) {
    if (r && r.wallet) club.wallet = r.wallet;
    pintarEstadoWallet();
  }

  function pasoWallet(lista, texto, extra) {
    var li = el('li');
    var p = el('p');
    texto.forEach(function (trozo) {
      if (typeof trozo === 'string') p.appendChild(document.createTextNode(trozo));
      else p.appendChild(el('strong', null, trozo[0]));
    });
    li.appendChild(p);
    if (extra) {
      var acciones = el('div', 'wallet-config__acciones');
      extra.forEach(function (x) { acciones.appendChild(x); });
      li.appendChild(acciones);
    }
    lista.appendChild(li);
    return li;
  }

  function bloqueWallet(cual, nombre, datos, textoEstado, abrirPorDefecto, chip) {
    var s = el('section', 'wallet-config' + (datos.activo && !chip ? ' es-activo' : ''));
    var cab = el('div', 'wallet-config__cabeza');
    cab.appendChild(el('h4', null, nombre));
    cab.appendChild(el('span', 'wallet-config__chip', chip || (datos.activo ? 'Lista' : 'Sin configurar')));
    s.appendChild(cab);
    s.appendChild(el('p', 'wallet-config__estado', textoEstado));
    var det = el('details', 'wallet-config__pasos');
    det.open = walletUi.abierto[cual] !== undefined ? walletUi.abierto[cual] : abrirPorDefecto;
    det.addEventListener('toggle', function () { walletUi.abierto[cual] = det.open; });
    s.appendChild(det);
    var aviso = el('p', 'admin__estado wallet-config__aviso');
    aviso.id = 'wallet-aviso-' + cual;
    aviso.setAttribute('aria-live', 'polite');
    s.appendChild(aviso);
    return { seccion: s, detalles: det };
  }

  /* Si el fallo ya sale como estado de Google Wallet, no se repite debajo */
  function mensajeComprobacion(r, c) {
    var guardada = r.wallet && r.wallet.google.comprobacion;
    if (!c.ok && guardada && !guardada.ok && guardada.mensaje === c.mensaje) avisoWallet('google', '');
    else avisoWallet('google', c.mensaje, !c.ok, c.ok);
  }

  function descargarTexto(nombre, texto) {
    var url = URL.createObjectURL(new Blob([texto], { type: 'application/octet-stream' }));
    var a = el('a');
    a.href = url; a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  function pintarEstadoWallet() {
    var cont = $('club-wallet');
    if (!cont) return;
    cont.innerHTML = '';
    var w = club.wallet;
    if (!w) return;
    cont.appendChild(el('p', 'meta', 'Tarjeta en el móvil (Wallet)'));
    var rejilla = el('div', 'wallet-config__rejilla');
    cont.appendChild(rejilla);

    /* ---- Apple Wallet ---- */
    var a = w.apple;
    var textoA;
    var diasA = a.caduca ? Math.floor((new Date(a.caduca) - Date.now()) / 86400000) : null;
    if (a.activo) {
      textoA = 'Los socios con iPhone ya pueden añadir la tarjeta (' + a.passTypeId + ').';
      if (a.registrados) textoA += ' ' + (a.registrados === 1 ? '1 iPhone la tiene.' : a.registrados + ' iPhone la tienen.');
      if (a.caduca) textoA += ' El certificado caduca el ' + fCorta.format(new Date(a.caduca)) + '.';
    } else textoA = a.motivo;
    var bA = bloqueWallet('apple', 'Apple Wallet', a, textoA, !a.activo || (diasA !== null && diasA < 30));
    if (a.activo && diasA !== null && diasA < 30) bA.seccion.classList.add('es-aviso');
    var resumenA = el('summary', null, a.activo ? 'Renovar o cambiar el certificado' : 'Cómo activarla (unos 5 minutos)');
    bA.detalles.appendChild(resumenA);
    var pasosA = el('ol', 'wallet-config__lista');
    var bSolicitud = el('button', 'boton boton--lleno boton--mini', a.solicitudPendiente ? 'Descargar la solicitud otra vez' : 'Descargar solicitud');
    bSolicitud.type = 'button';
    bSolicitud.addEventListener('click', function () {
      walletOcupado(true);
      avisoWallet('apple', 'Preparando la solicitud…');
      api('POST', '/api/club/wallet/apple/solicitud').then(function (r) {
        descargarTexto('SONO.certSigningRequest', r.solicitud);
        walletUi.abierto.apple = true;
        avisoWallet('apple', 'Solicitud descargada (SONO.certSigningRequest). Ahora el paso 2.', false, true);
        ponerWallet(r);
      }).catch(function (err) {
        if (!sesionCaducada(err)) avisoWallet('apple', err.message, true);
      }).then(function () { walletOcupado(false); });
    });
    pasoWallet(pasosA, ['Descarga la solicitud de certificado. La clave secreta se crea en el servidor y no sale de él.'], [bSolicitud]);
    pasoWallet(pasosA, [
      'En Apple Developer, en ', ['Identifiers'], ', pulsa + y crea un ', ['Pass Type ID'],
      ' (por ejemplo «Club SOÑO» con pass.es.sono.club). Después, en ', ['Certificates'], ' pulsa +, elige ',
      ['Pass Type ID Certificate'], ', escoge ese ID, sube la solicitud y descarga el certificado (pass.cer).'
    ], [
      enlaceFuera('Pass Type IDs', 'https://developer.apple.com/account/resources/identifiers/list/passTypeId'),
      enlaceFuera('Certificados', 'https://developer.apple.com/account/resources/certificates/add')
    ]);
    var lCert = el('label', 'boton boton--lleno boton--mini wallet-config__archivo', 'Subir certificado');
    var iCert = el('input', 'oculto');
    iCert.type = 'file'; iCert.id = 'wallet-cert';
    lCert.appendChild(iCert);
    iCert.addEventListener('change', function () {
      var f = iCert.files && iCert.files[0];
      if (!f) return;
      if (f.size > 60000) { avisoWallet('apple', 'Ese archivo es demasiado grande para ser un certificado.', true); iCert.value = ''; return; }
      walletOcupado(true);
      avisoWallet('apple', 'Subiendo el certificado…');
      api('POST', '/api/club/wallet/apple/certificado', f, { binario: true }).then(function (r) {
        var ok = r.wallet && r.wallet.apple.activo;
        walletUi.abierto.apple = !ok;
        ponerWallet(r);
        avisoWallet('apple', ok ? '¡Listo! Apple Wallet ya está activa.' : 'Certificado guardado. ' + r.wallet.apple.motivo, !ok, ok);
      }).catch(function (err) {
        if (!sesionCaducada(err)) avisoWallet('apple', err.message, true);
      }).then(function () { walletOcupado(false); iCert.value = ''; });
    });
    pasoWallet(pasosA, ['Sube aquí el certificado que te ha dado Apple. El certificado intermedio de Apple lo descarga el servidor solo.'], [lCert]);
    if (!a.activo && /intermedio/.test(a.motivo)) {
      pasoWallet(pasosA, ['El servidor no ha podido descargar el certificado intermedio de Apple. Descárgalo tú y súbelo con el mismo botón del paso 3.'], [
        enlaceFuera('Certificado intermedio (G4)', 'https://www.apple.com/certificateauthority/AppleWWDRCAG4.cer')
      ]);
    }
    bA.detalles.appendChild(pasosA);
    bA.detalles.appendChild(el('p', 'admin__ayuda', 'Si el iPhone no te deja guardar el archivo .cer, haz los pasos 2 y 3 desde un ordenador (también puedes abrir este panel allí). El certificado dura un año: cuando vaya a caducar, repite estos pasos.'));
    rejilla.appendChild(bA.seccion);

    /* ---- Google Wallet ---- */
    var g = w.google;
    var fallaG = g.activo && g.comprobacion && !g.comprobacion.ok;
    var textoG = fallaG ? g.comprobacion.mensaje
      : g.activo ? 'Los socios con Android ya pueden guardar la tarjeta (emisor ' + g.issuerId + ').' : g.motivo;
    var bG = bloqueWallet('google', 'Google Wallet', g, textoG, !g.activo || fallaG, fallaG ? 'Falta un paso' : '');
    if (fallaG) bG.seccion.classList.add('es-aviso');
    bG.detalles.appendChild(el('summary', null, g.activo ? 'Cambiar los datos de Google' : 'Cómo activarla (unos 10 minutos)'));
    var pasosG = el('ol', 'wallet-config__lista');
    pasoWallet(pasosG, [
      'En la Google Pay & Wallet Console, abre ', ['Google Wallet API'], ' y copia el ', ['Issuer ID'], ' (un número largo).'
    ], [enlaceFuera('Wallet Console', 'https://pay.google.com/business/console')]);
    pasoWallet(pasosG, [
      'En Google Cloud, crea un proyecto y activa la ', ['Google Wallet API'], '. Luego, en ', ['Cuentas de servicio'],
      ', crea una cuenta de servicio (sin permisos).'
    ], [
      enlaceFuera('Activar la API', 'https://console.cloud.google.com/apis/library/walletobjects.googleapis.com'),
      enlaceFuera('Cuentas de servicio', 'https://console.cloud.google.com/iam-admin/serviceaccounts')
    ]);

    /* Paso 3: la clave. Lo recomendado es que la cree el servidor y solo se suba su certificado a Google Cloud */
    var bCert = el('button', 'boton boton--lleno boton--mini', g.certificadoServidor ? 'Descargar el certificado otra vez' : 'Crear certificado');
    bCert.type = 'button';
    bCert.addEventListener('click', function () {
      walletOcupado(true);
      avisoWallet('google', 'Preparando el certificado…');
      api('POST', '/api/club/wallet/google/certificado').then(function (r) {
        descargarTexto('sono-google-wallet.pem', r.certificado);
        walletUi.abierto.google = true;
        ponerWallet(r);
        avisoWallet('google', 'Certificado descargado (sono-google-wallet.pem). Súbelo en la cuenta de servicio: Claves → Agregar clave → Subir clave existente.', false, true);
      }).catch(function (err) {
        if (!sesionCaducada(err)) avisoWallet('google', err.message, true);
      }).then(function () { walletOcupado(false); });
    });
    var lJson = el('label', 'boton boton--borde boton--mini wallet-config__archivo', walletUi.cuentaNombre ? 'Cambiar archivo .json' : 'O elegir una clave .json');
    var iJson = el('input', 'oculto');
    iJson.type = 'file'; iJson.id = 'wallet-json'; iJson.accept = 'application/json,.json';
    lJson.appendChild(iJson);
    var nombreJson = el('span', 'wallet-config__archivo-nombre', walletUi.cuentaNombre || '');
    iJson.addEventListener('change', function () {
      var f = iJson.files && iJson.files[0];
      if (!f) return;
      if (f.size > 20000) { avisoWallet('google', 'Ese archivo es demasiado grande para ser la clave de una cuenta de servicio.', true); return; }
      var lector = new FileReader();
      lector.onload = function () {
        var j = null;
        try { j = JSON.parse(lector.result); } catch (e) { j = null; }
        if (!j || j.type !== 'service_account' || !j.client_email || !j.private_key) {
          walletUi.cuenta = null; walletUi.cuentaNombre = '';
          avisoWallet('google', 'Ese archivo no es la clave JSON de una cuenta de servicio.', true);
          nombreJson.textContent = '';
          return;
        }
        walletUi.cuenta = j; walletUi.cuentaNombre = f.name + ' · ' + j.client_email;
        nombreJson.textContent = walletUi.cuentaNombre;
        lJson.firstChild.textContent = 'Cambiar archivo .json';
        avisoWallet('google', 'Archivo elegido. Ahora pulsa «Guardar y comprobar».', false, true);
      };
      lector.readAsText(f);
      iJson.value = '';
    });
    pasoWallet(pasosG, [
      'Dale una clave a la cuenta de servicio. Lo más seguro es que la cree el servidor: pulsa ', ['Crear certificado'],
      ' y, en la cuenta de servicio → Claves → Agregar clave → ', ['Subir clave existente'],
      ', sube ese archivo. Así la clave privada no sale nunca del servidor. (Si ya tienes una clave .json, también vale.)'
    ], [bCert, lJson, nombreJson]);

    var form = el('form', 'wallet-config__form');
    form.noValidate = true;
    var cIssuer = el('div', 'campo');
    var lIssuer = el('label', null, 'Issuer ID'); lIssuer.htmlFor = 'wallet-issuer';
    var iIssuer = el('input'); iIssuer.id = 'wallet-issuer'; iIssuer.type = 'text'; iIssuer.inputMode = 'numeric';
    iIssuer.placeholder = '3388000000012345678'; iIssuer.setAttribute('autocomplete', 'off');
    iIssuer.value = walletUi.issuer || g.issuerId || '';
    iIssuer.addEventListener('input', function () { walletUi.issuer = iIssuer.value; });
    cIssuer.appendChild(lIssuer); cIssuer.appendChild(iIssuer);
    form.appendChild(cIssuer);
    var cEmail = el('div', 'campo');
    var lEmail = el('label', null, 'Correo de la cuenta de servicio'); lEmail.htmlFor = 'wallet-email';
    var iEmail = el('input'); iEmail.id = 'wallet-email'; iEmail.type = 'email';
    iEmail.placeholder = 'nombre@proyecto.iam.gserviceaccount.com'; iEmail.setAttribute('autocomplete', 'off');
    iEmail.value = walletUi.email || (g.modo === 'servidor' ? g.email : '') || '';
    iEmail.addEventListener('input', function () { walletUi.email = iEmail.value; });
    cEmail.appendChild(lEmail); cEmail.appendChild(iEmail);
    form.appendChild(cEmail);
    var bGuardar = el('button', 'boton boton--lleno boton--mini', 'Guardar y comprobar');
    bGuardar.type = 'submit';
    form.appendChild(bGuardar);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var issuer = iIssuer.value.replace(/\s+/g, '');
      var email = iEmail.value.trim().toLowerCase();
      if (!issuer && !g.issuerId) { avisoWallet('google', 'Escribe el Issuer ID.', true); iIssuer.focus(); return; }
      if (issuer && !/^\d{6,25}$/.test(issuer)) { avisoWallet('google', 'El Issuer ID son solo números.', true); iIssuer.focus(); return; }
      var datos = {};
      if (issuer) datos.issuerId = issuer;
      if (walletUi.cuenta) datos.cuenta = walletUi.cuenta;
      else if (email && email !== (g.modo === 'servidor' ? g.email : '')) datos.email = email;
      if (!datos.cuenta && !datos.email && !g.email) {
        avisoWallet('google', g.certificadoServidor ? 'Escribe el correo de la cuenta de servicio a la que subiste el certificado.' : 'Primero crea el certificado (paso 3) o elige una clave .json.', true);
        if (g.certificadoServidor) iEmail.focus();
        return;
      }
      walletOcupado(true);
      avisoWallet('google', 'Guardando y comprobando con Google…');
      api('POST', '/api/club/wallet/google', datos).then(function (r) {
        walletUi.cuenta = null; walletUi.cuentaNombre = ''; walletUi.issuer = ''; walletUi.email = '';
        var c = r.comprobacion;
        walletUi.abierto.google = !(c && c.ok);
        ponerWallet(r);
        if (c) mensajeComprobacion(r, c);
        else avisoWallet('google', 'Guardado. ' + r.wallet.google.motivo, true);
      }).catch(function (err) {
        if (!sesionCaducada(err)) avisoWallet('google', err.message, true);
      }).then(function () { walletOcupado(false); });
    });
    var liForm = pasoWallet(pasosG, ['Escribe aquí el Issuer ID y el correo de la cuenta de servicio, y pulsa «Guardar y comprobar».']);
    liForm.appendChild(form);
    var textoInvita = ['En la Wallet Console, en ', ['Usuarios'], ', invita al correo de la cuenta de servicio con permiso de ', ['Desarrollador'], '.'];
    var extraInvita = [];
    if (g.email) {
      textoInvita.push(' Es este: ');
      textoInvita.push([g.email]);
      var bCopiar = el('button', 'boton boton--borde boton--mini', 'Copiar correo');
      bCopiar.type = 'button';
      bCopiar.addEventListener('click', function () {
        var hecho = function () { bCopiar.textContent = 'Copiado'; setTimeout(function () { if (bCopiar.isConnected) bCopiar.textContent = 'Copiar correo'; }, 2000); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(g.email).then(hecho, function () { avisoWallet('google', g.email); });
        else avisoWallet('google', g.email);
      });
      extraInvita.push(bCopiar);
    }
    if (g.activo) {
      var bComprobar = el('button', 'boton boton--borde boton--mini', 'Comprobar con Google');
      bComprobar.type = 'button';
      bComprobar.addEventListener('click', function () {
        walletOcupado(true);
        avisoWallet('google', 'Comprobando con Google…');
        api('POST', '/api/club/wallet/google/comprobar').then(function (r) {
          ponerWallet(r);
          mensajeComprobacion(r, r.comprobacion);
        }).catch(function (err) {
          if (!sesionCaducada(err)) avisoWallet('google', err.message, true);
        }).then(function () { walletOcupado(false); });
      });
      extraInvita.push(bComprobar);
    }
    pasoWallet(pasosG, textoInvita, extraInvita.length ? extraInvita : null);
    pasoWallet(pasosG, [
      'Mientras Google no revise tu cuenta, solo pueden guardar la tarjeta los usuarios de prueba. En la Wallet Console, en Google Wallet API, pulsa ',
      ['Solicitar acceso de publicación'], ' para que la pueda guardar cualquiera.'
    ]);
    bG.detalles.appendChild(pasosG);
    rejilla.appendChild(bG.seccion);

    if (!w.https) {
      cont.appendChild(el('p', 'admin__ayuda', 'Abre este panel desde la dirección https de la web (con su dominio): Google Wallet la necesita y así las tarjetas de los iPhone se actualizan solas.'));
    }
    ['apple', 'google'].forEach(function (cual) {
      var x = walletUi.aviso[cual];
      if (x) avisoWallet(cual, x.t, x.error, x.ok);
    });
    if (walletUi.ocupado) walletOcupado(true);
  }

  function cargarSocios() {
    api('GET', '/api/club/socios').then(function (r) {
      club.socios = r.socios;
      club.ajustes = r.club;
      club.wallet = r.wallet || null;
      if (pestana === 'club') { pintarListaSocios(); pintarEstadoWallet(); }
    }).catch(function (err) {
      if (sesionCaducada(err)) return;
      var lista = $('club-lista');
      if (lista) { lista.innerHTML = ''; lista.appendChild(el('p', 'estado-vacio', err.message)); }
    });
  }

  function pintarListaSocios() {
    var lista = $('club-lista');
    if (!lista) return;
    var necesarios = (club.ajustes && club.ajustes.sellos) || 10;
    var q = sinAcentos(club.filtro).replace(/[\s-]/g, '');
    var visibles = club.socios.filter(function (s) {
      if (!q) return true;
      return [s.nombre, s.email, s.telefono, s.codigo].some(function (v) { return sinAcentos(v).replace(/[\s-]/g, '').indexOf(q) !== -1; });
    });
    $('club-titulo-lista').textContent = 'Socios (' + club.socios.length + ')';
    lista.innerHTML = '';
    if (!club.socios.length) { lista.appendChild(el('p', 'estado-vacio', 'Todavía no hay socios. Se apuntan desde la web, en la sección «Club».')); return; }
    if (!visibles.length) { lista.appendChild(el('p', 'estado-vacio', 'Ningún socio coincide con la búsqueda.')); return; }
    visibles.slice(0, 200).forEach(function (s) {
      var b = el('button', 'socio-fila' + (club.elegido && club.elegido.id === s.id ? ' es-elegido' : ''));
      b.type = 'button';
      var izq = el('span', 'socio-fila__datos');
      izq.appendChild(el('span', 'socio-fila__nombre', s.nombre));
      izq.appendChild(el('span', 'socio-fila__meta', [s.email, s.telefono, codigoBonito(s.codigo)].filter(Boolean).join(' · ')));
      b.appendChild(izq);
      var der = el('span', 'socio-fila__sellos' + (s.sellos >= necesarios ? ' es-premio' : ''), s.sellos >= necesarios ? 'Premio' : s.sellos + '/' + necesarios);
      b.appendChild(der);
      b.addEventListener('click', function () {
        api('GET', '/api/club/socios/' + s.id).then(function (r) { elegir(r.socio, r.club); })
          .catch(function (err) { if (!sesionCaducada(err)) avisoClub(err.message, true); });
      });
      lista.appendChild(b);
    });
    if (visibles.length > 200) lista.appendChild(el('p', 'estado-vacio', 'Se muestran 200. Busca para encontrar al resto.'));
  }

  function elegir(s, ajustes, desdeSellos) {
    club.elegido = s;
    if (ajustes) club.ajustes = ajustes;
    club.clave = '';
    // Actualiza también la fila de la lista
    var i = club.socios.findIndex(function (x) { return x.id === s.id; });
    var resumen = Object.assign({}, s); delete resumen.historial;
    if (i === -1) club.socios.unshift(resumen); else club.socios[i] = resumen;
    pintarFicha(desdeSellos);
    pintarListaSocios();
    // Solo se baja hasta la ficha si no se ve (al elegir un socio de la lista);
    // así, tras escanear, el lector sigue a la vista para el siguiente cliente
    var ficha = $('club-ficha');
    if (ficha && desdeSellos === undefined) {
      var caja = cuerpo.getBoundingClientRect();
      var r = ficha.getBoundingClientRect();
      if (r.top < caja.top || r.top > caja.bottom - 120) {
        cuerpo.scrollTop = Math.max(0, r.top - caja.top + cuerpo.scrollTop - 16);
      }
    }
  }

  function pintarFicha(desdeSellos) {
    var ficha = $('club-ficha');
    var s = club.elegido;
    if (!ficha || !s) return;
    var necesarios = (club.ajustes && club.ajustes.sellos) || 10;
    var premio = (club.ajustes && club.ajustes.premio) || 'un desayuno gratis';
    var tienePremio = s.sellos >= necesarios;
    ficha.hidden = false;
    ficha.innerHTML = '';
    var cab = el('div', 'club-admin__ficha-cabeza');
    var nombre = el('div');
    nombre.appendChild(el('h3', 'club-admin__nombre', s.nombre));
    nombre.appendChild(el('p', 'socio-fila__meta', [s.email, s.telefono, 'Tarjeta ' + codigoBonito(s.codigo)].filter(Boolean).join(' · ')));
    cab.appendChild(nombre);
    var cerrarFicha = el('button', 'boton boton--borde boton--mini', 'Cerrar');
    cerrarFicha.type = 'button';
    cerrarFicha.addEventListener('click', function () { club.elegido = null; ficha.hidden = true; pintarListaSocios(); });
    cab.appendChild(cerrarFicha);
    ficha.appendChild(cab);

    var sellos = el('div', 'tarjeta-sellos tarjeta-sellos--panel');
    pintarSellos(sellos, Math.min(s.sellos, necesarios), necesarios, desdeSellos);
    ficha.appendChild(sellos);
    var resumen = s.sellos + ' de ' + necesarios + ' sellos · ' + (s.total === 1 ? '1 desayuno' : s.total + ' desayunos') + ' en total' +
      (s.canjes ? ' · ' + (s.canjes === 1 ? '1 premio canjeado' : s.canjes + ' premios canjeados') : '');
    ficha.appendChild(el('p', 'club-admin__resumen', resumen));
    if (tienePremio) ficha.appendChild(el('p', 'premio-aviso', 'Tiene ' + premio + ' para canjear.'));

    var acc = el('div', 'club-admin__acciones');
    var mas = el('button', 'boton boton--lleno club-admin__mas', '+1 sello');
    mas.type = 'button';
    mas.addEventListener('click', function () { accionSocio('sellos', { cantidad: 1 }, 'Sello añadido a ' + s.nombre + '.'); });
    acc.appendChild(mas);
    var menos = el('button', 'boton boton--borde', '−1');
    menos.type = 'button';
    menos.setAttribute('aria-label', 'Quitar un sello');
    menos.disabled = s.sellos === 0;
    menos.addEventListener('click', function () { accionSocio('sellos', { cantidad: -1 }, 'Sello quitado.'); });
    acc.appendChild(menos);
    var canjear = el('button', 'boton ' + (tienePremio ? 'boton--lleno' : 'boton--borde'), 'Canjear premio');
    canjear.type = 'button';
    canjear.disabled = !tienePremio;
    canjear.addEventListener('click', function () { accionSocio('canjear', {}, 'Premio canjeado. La tarjeta vuelve a empezar.'); });
    acc.appendChild(canjear);
    ficha.appendChild(acc);

    var hist = el('div', 'club-admin__historial');
    hist.appendChild(el('p', 'meta', 'Últimos movimientos'));
    var ul = el('ul', 'movimientos');
    pintarMovimientos(ul, s.historial, 'Sin movimientos todavía.');
    hist.appendChild(ul);
    ficha.appendChild(hist);

    var extra = el('div', 'acciones-mini club-admin__extra');
    extra.appendChild(botonMini('Nueva contraseña', function () {
      api('POST', '/api/club/socios/' + s.id + '/clave', {}).then(function (r) {
        club.clave = r.clave;
        pintarFicha();
      }).catch(function (err) { if (!sesionCaducada(err)) avisoClub(err.message, true); });
    }));
    extra.appendChild(botonBorrar('Borrar socio', function () {
      api('DELETE', '/api/club/socios/' + s.id).then(function () {
        club.socios = club.socios.filter(function (x) { return x.id !== s.id; });
        club.elegido = null;
        ficha.hidden = true;
        pintarListaSocios();
        avisoClub('Socio borrado.');
      }).catch(function (err) { if (!sesionCaducada(err)) avisoClub(err.message, true); });
    }));
    ficha.appendChild(extra);
    if (club.clave) {
      var caja = el('p', 'club-admin__clave');
      caja.appendChild(document.createTextNode('Contraseña provisional: '));
      caja.appendChild(el('strong', null, club.clave));
      caja.appendChild(document.createTextNode(' Dísela al socio: entrará con ella y su email. Solo se enseña ahora.'));
      ficha.appendChild(caja);
    }
  }

  function accionSocio(accion, datos, hecho) {
    var s = club.elegido;
    if (!s) return;
    var antes = s.sellos;
    datos.por = quienAtiende();
    document.querySelectorAll('.club-admin__acciones .boton').forEach(function (b) { b.disabled = true; });
    api('POST', '/api/club/socios/' + s.id + '/' + accion, datos).then(function (r) {
      var necesarios = (r.club && r.club.sellos) || 10;
      elegir(r.socio, r.club, r.socio.sellos > antes ? Math.min(antes, necesarios) : undefined);
      avisoClub(typeof hecho === 'function' ? hecho(r.socio, necesarios) : hecho, false, true);
      if (navigator.vibrate) navigator.vibrate(40);
    }).catch(function (err) {
      if (!sesionCaducada(err)) avisoClub(err.message, true);
      pintarFicha();
    });
  }

  /* Al escanear el QR se pone el sello directamente. No se pone solo si:
     - la tarjeta ya está completa (toca canjear el premio), o
     - a ese socio ya se le puso un sello escaneando hace menos de 2 minutos
       (para no sumar dos por leer el mismo QR dos veces). En ese caso se pulsa «+1 sello». */
  var ultimoEscaneo = { codigo: '', hora: 0 };
  function buscarCodigo(texto, escaneado) {
    avisoClub('Buscando la tarjeta…');
    api('POST', '/api/club/buscar', { codigo: texto }).then(function (r) {
      var i = $('club-codigo'); if (i) i.value = '';
      elegir(r.socio, r.club);
      if (navigator.vibrate) navigator.vibrate(60);
      var s = r.socio;
      var necesarios = (r.club && r.club.sellos) || 10;
      var premio = (r.club && r.club.premio) || 'un desayuno gratis';
      if (!escaneado) { avisoClub('Tarjeta de ' + s.nombre + '. Pulsa «+1 sello» para sellar.'); return; }
      if (s.sellos >= necesarios) {
        avisoClub('Tarjeta de ' + s.nombre + ' completa: tiene ' + premio + '. Pulsa «Canjear premio».', false, true);
        return;
      }
      var segundos = Math.round((Date.now() - ultimoEscaneo.hora) / 1000);
      if (ultimoEscaneo.codigo === s.codigo && segundos < 120) {
        avisoClub('A ' + s.nombre + ' ya se le puso un sello hace ' + segundos + ' s. Si es otro desayuno, pulsa «+1 sello».', true);
        return;
      }
      ultimoEscaneo = { codigo: s.codigo, hora: Date.now() };
      accionSocio('sellos', { cantidad: 1 }, function (socioNuevo, n) {
        var faltan = n - socioNuevo.sellos;
        return 'Sello añadido a ' + socioNuevo.nombre + ': ' + Math.min(socioNuevo.sellos, n) + ' de ' + n +
          (faltan <= 0 ? '. ¡Tarjeta completa! La próxima vez, canjea el premio.' : '.');
      });
    }).catch(function (err) { if (!sesionCaducada(err)) avisoClub(err.message, true); });
  }

  /* Lector de QR: usa el del navegador si lo trae; si no, carga jsQR (solo al escanear) */
  function cargarJsQR() {
    return new Promise(function (ok, mal) {
      if (window.jsQR) { ok(); return; }
      var s = document.createElement('script');
      s.src = '/vendor/jsQR.js';
      s.onload = function () { ok(); };
      s.onerror = function () { mal(new Error('No se ha podido cargar el lector de QR. Escribe el código de la tarjeta.')); };
      document.head.appendChild(s);
    });
  }
  function lectorJsQR() {
    return cargarJsQR().then(function () {
      var lienzo = document.createElement('canvas');
      var ctx = lienzo.getContext('2d', { willReadFrequently: true });
      return function (video) {
        var w = video.videoWidth, h = video.videoHeight;
        if (!w || !h) return Promise.resolve(null);
        var escala = Math.min(1, 720 / Math.max(w, h));
        lienzo.width = Math.round(w * escala);
        lienzo.height = Math.round(h * escala);
        ctx.drawImage(video, 0, 0, lienzo.width, lienzo.height);
        var img = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
        var res = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
        return Promise.resolve(res ? res.data : null);
      };
    });
  }
  function crearLector() {
    if ('BarcodeDetector' in window && window.BarcodeDetector.getSupportedFormats) {
      return window.BarcodeDetector.getSupportedFormats().then(function (formatos) {
        if (formatos.indexOf('qr_code') === -1) return lectorJsQR();
        var detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        return function (video) {
          return detector.detect(video).then(function (c) { return c.length ? c[0].rawValue : null; });
        };
      }).catch(function () { return lectorJsQR(); });
    }
    return lectorJsQR();
  }
  function pararEscaner() {
    escaner.activo = false;
    clearTimeout(escaner.temporizador);
    if (escaner.stream) { escaner.stream.getTracks().forEach(function (pista) { pista.stop(); }); escaner.stream = null; }
    var caja = $('club-camara');
    if (caja) caja.hidden = true;
    var video = $('club-video');
    if (video) video.srcObject = null;
  }
  function escanear() {
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      avisoClub('La cámara solo funciona cuando la web va por https (con su dominio). Mientras, escribe el código que sale debajo del QR.', true);
      return;
    }
    pararEscaner();
    var caja = $('club-camara');
    var video = $('club-video');
    caja.hidden = false;
    avisoClub('Apunta la cámara al QR de la tarjeta.');
    escaner.activo = true;
    Promise.all([
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }),
      crearLector()
    ]).then(function (res) {
      if (!escaner.activo) { res[0].getTracks().forEach(function (p) { p.stop(); }); return; }
      escaner.stream = res[0];
      var leer = res[1];
      video.srcObject = escaner.stream;
      var reproducir = video.play();
      if (reproducir && reproducir.catch) reproducir.catch(function () {});
      var avisoOtro = false;
      (function vuelta() {
        if (!escaner.activo) return;
        leer(video).then(function (leido) {
          if (!escaner.activo) return;
          if (leido && /^SONO:/i.test(leido)) { pararEscaner(); buscarCodigo(leido, true); return; }
          if (leido && !avisoOtro) { avisoOtro = true; avisoClub('Ese QR no es de una tarjeta de SOÑO.', true); }
          escaner.temporizador = setTimeout(vuelta, 220);
        }).catch(function () { escaner.temporizador = setTimeout(vuelta, 400); });
      })();
    }).catch(function (err) {
      pararEscaner();
      avisoClub(err && err.name === 'NotAllowedError'
        ? 'Sin permiso para usar la cámara. Permítelo en el navegador o escribe el código de la tarjeta.'
        : (err && err.message) || 'No se ha podido abrir la cámara. Escribe el código de la tarjeta.', true);
    });
  }
  modalAdmin.addEventListener('close', pararEscaner);

  /* Pestaña: historial de versiones
     Cada vez que se guarda la carta, las fotos, los horarios o los ajustes queda una versión.
     Volver a una versión cambia solo esa parte de la web y también se puede deshacer. */
  var historial = { filtro: '' };
  var fHistorial = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  var CLAVE_DE_SECCION = { carta: 'carta', galeria: 'galeria', horario: 'horario', datos: 'datos', textos: 'textos', mes: 'mes' };

  function panelHistorial() {
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Cada vez que guardas cambios en los ajustes, los textos, la carta, lo mejor del mes, las fotos o los horarios queda aquí una versión con lo que cambió. Si algo no te convence, vuelve a una versión anterior: solo cambia esa parte de la web, y la versión de ahora también se guarda, así que puedes deshacerlo.'));
    var filtros = el('div', 'historial__filtros');
    filtros.setAttribute('role', 'group');
    filtros.setAttribute('aria-label', 'Ver versiones de');
    [['', 'Todo'], ['datos', 'Ajustes'], ['textos', 'Textos'], ['carta', 'Carta'], ['mes', 'Del mes'], ['galeria', 'Fotos'], ['horario', 'Horarios']].forEach(function (f) {
      var b = el('button', 'historial__filtro', f[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', historial.filtro === f[0] ? 'true' : 'false');
      b.addEventListener('click', function () { historial.filtro = f[0]; pintarPanel(); });
      filtros.appendChild(b);
    });
    cuerpo.appendChild(filtros);
    var lista = el('div', 'registros');
    lista.appendChild(el('p', 'estado-vacio', 'Cargando el historial…'));
    cuerpo.appendChild(lista);
    api('GET', '/api/versiones').then(function (r) {
      if (pestana !== 'historial') return;
      lista.innerHTML = '';
      var visibles = r.versiones.filter(function (v) { return !historial.filtro || v.seccion === historial.filtro; });
      if (!visibles.length) { lista.appendChild(el('p', 'estado-vacio', 'Todavía no hay versiones guardadas.')); return; }
      visibles.forEach(function (v) { lista.appendChild(tarjetaVersion(v)); });
    }).catch(function (err) {
      if (sesionCaducada(err)) return;
      lista.innerHTML = '';
      lista.appendChild(el('p', 'estado-vacio', err.message));
    });
  }

  function tarjetaVersion(v) {
    var t = el('article', 'registro version' + (v.actual ? ' version--actual' : ''));
    var cab = el('div', 'registro__cabecera');
    var titulo = el('p', 'registro__titulo');
    titulo.appendChild(el('span', 'etiqueta-tipo', v.nombre));
    var fecha = fHistorial.format(new Date(v.fecha));
    titulo.appendChild(document.createTextNode(fecha.charAt(0).toUpperCase() + fecha.slice(1)));
    cab.appendChild(titulo);
    if (v.actual) cab.appendChild(el('span', 'version__actual', 'Es la que se ve ahora'));
    t.appendChild(cab);
    var ul = el('ul', 'version__cambios');
    v.resumen.forEach(function (linea) { ul.appendChild(el('li', null, linea)); });
    t.appendChild(ul);
    if (!v.actual) {
      var acc = el('div', 'acciones-mini');
      var texto = 'Volver a esta versión de ' + v.nombre.toLowerCase();
      var b = botonMini(texto, function () {
        if (b.getAttribute('data-confirmar') !== '1') {
          b.setAttribute('data-confirmar', '1');
          b.textContent = '¿Seguro? Toca otra vez';
          setTimeout(function () { if (b.isConnected) { b.removeAttribute('data-confirmar'); b.textContent = texto; } }, 4000);
          return;
        }
        b.disabled = true;
        api('POST', '/api/versiones/' + v.id + '/restaurar').then(function (r) {
          var k = CLAVE_DE_SECCION[r.seccion];
          estado[k] = r.valor;
          borradores[k] = null;
          sucio[k] = false;
          pintarTodo();
          pintarPanel();
          mostrarEstado(v.nombre + ' vuelve a estar como el ' + fHistorial.format(new Date(v.fecha)) + '. Ya se ve en la web.');
        }).catch(function (err) {
          b.disabled = false;
          if (!sesionCaducada(err)) mostrarEstado(err.message, true);
        });
      });
      acc.appendChild(b);
      t.appendChild(acc);
    }
    return t;
  }

  /* Pestaña: pedidos para llevar */
  var fHora = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  function panelPedidos() {
    cuerpo.appendChild(el('p', 'admin__ayuda', 'Pedidos para llevar que llegan desde la web, del más nuevo al más antiguo. Bórralos cuando estén entregados. Los de hace más de 30 días se borran solos.'));
    var cont = el('div', 'registros');
    cont.appendChild(el('p', 'estado-vacio', 'Cargando pedidos…'));
    cuerpo.appendChild(cont);
    api('GET', '/api/pedidos').then(function (r) {
      if (pestana !== 'pedidos') return;
      cont.innerHTML = '';
      ponerContador('pedidos', r.pedidos.length);
      if (!r.pedidos.length) { cont.appendChild(el('p', 'estado-vacio', 'Todavía no hay pedidos.')); return; }
      r.pedidos.forEach(function (x) {
        var t = el('article', 'registro');
        var cab = el('div', 'registro__cabecera');
        var titulo = el('p', 'registro__titulo');
        titulo.appendChild(el('span', 'etiqueta-tipo', x.tipo === 'domicilio' ? 'A domicilio' : 'Para recoger'));
        titulo.appendChild(document.createTextNode(x.nombre));
        cab.appendChild(titulo);
        cab.appendChild(el('p', 'registro__meta', fHora.format(new Date(x.creado))));
        t.appendChild(cab);
        var datos = el('p', 'registro__datos');
        var tel = el('a', null, x.telefono); tel.href = 'tel:' + x.telefono.replace(/[^\d+]/g, ''); datos.appendChild(tel);
        if (x.direccion) datos.appendChild(el('span', null, x.direccion));
        t.appendChild(datos);
        if (x.recogida) {
          var cuando = fDiaLargo.format(new Date(x.recogida.fecha + 'T12:00:00'));
          t.appendChild(el('p', 'registro__recogida', 'Pasa a recogerlo el ' + cuando + ' a las ' + x.recogida.hora));
        }
        var ul = el('ul', 'registro__lineas');
        x.lineas.forEach(function (l) {
          var li = el('li');
          li.appendChild(el('span', null, l.cantidad + ' × ' + l.nombre));
          li.appendChild(el('span', null, euros(precioNum(l.precio) * l.cantidad)));
          ul.appendChild(li);
        });
        t.appendChild(ul);
        t.appendChild(el('p', 'registro__total', 'Total: ' + x.total + '\u00a0€'));
        if (x.notas) t.appendChild(el('p', 'registro__texto', x.notas));
        var acc = el('div', 'acciones-mini');
        acc.appendChild(botonBorrar('Borrar pedido', function () {
          api('DELETE', '/api/pedidos/' + x.id).then(function () { if (pestana === 'pedidos') pintarPanel(); })
            .catch(function (err) { if (!sesionCaducada(err)) mostrarEstado(err.message, true); });
        }));
        t.appendChild(acc);
        cont.appendChild(t);
      });
    }).catch(function (err) {
      if (sesionCaducada(err)) return;
      cont.innerHTML = '';
      cont.appendChild(el('p', 'estado-vacio', err.message));
    });
  }

  function ponerContador(pest, n) {
    var tab = $('tab-' + pest);
    var base = { reservas: 'Reservas', mensajes: 'Mensajes', pedidos: 'Pedidos', resenas: 'Reseñas' }[pest];
    tab.textContent = n ? base + ' (' + n + ')' : base;
  }
  function actualizarContadores() {
    api('GET', '/api/reservas').then(function (r) {
      ponerContador('reservas', r.reservas.filter(function (x) { return x.fecha >= r.hoy; }).length);
    }).catch(function () {});
    api('GET', '/api/mensajes').then(function (r) { ponerContador('mensajes', r.mensajes.length); }).catch(function () {});
    api('GET', '/api/pedidos').then(function (r) { ponerContador('pedidos', r.pedidos.length); }).catch(function () {});
    api('GET', '/api/resenas/todas').then(function (r) { ponerContador('resenas', r.pendientes); }).catch(function () {});
  }

  /* Validación y guardado */
  function validar(k, b) {
    if (k === 'carta') {
      for (var g = 0; g < b.categorias.length; g++) {
        if (!texto(b.categorias[g].nombre)) return 'Hay un grupo sin nombre (el ' + (g + 1) + 'º). Escríbelo o borra el grupo.';
      }
      for (var i = 0; i < b.productos.length; i++) {
        var p = b.productos[i];
        if (!texto(p.nombre)) return 'Hay un producto sin nombre en «' + (nombreGrupo(b.categorias, p.cat) || 'la carta') + '». Escríbelo o elimina el producto.';
        if (!RE_PRECIO.test(texto(p.precio))) return 'Revisa el precio de «' + texto(p.nombre) + '»: escribe solo el número, por ejemplo 2,50.';
      }
    }
    if (k === 'mes') {
      // Si también se guarda la carta, se mira contra la carta nueva (por si se ha borrado el producto)
      var deCarta = sucio.carta && borradores.carta ? borradores.carta.productos : productos();
      for (var d = 0; d < b.items.length; d++) {
        var it = b.items[d];
        if (it.producto && !deCarta.some(function (q) { return q.id === it.producto; })) return 'El destacado ' + (d + 1) + ' es un producto que ya no está en la carta. Elige otro o escríbelo a mano.';
        if (!it.producto && !texto(it.nombre)) return 'Escribe el nombre del destacado ' + (d + 1) + ' o elige un producto de la carta.';
        if (!it.producto && texto(it.precio) && !RE_PRECIO.test(texto(it.precio))) return 'Revisa el precio de «' + texto(it.nombre) + '»: escribe solo el número, por ejemplo 2,50.';
      }
    }
    if (k === 'traducciones') {
      // Los textos del club llevan {premio} y {sellos}: la traducción tiene que llevarlos también
      var malas = [];
      ['gl', 'en'].forEach(function (i) {
        Object.keys(b[i]).forEach(function (es) {
          (es.match(/\{(premio|sellos)\}/g) || []).forEach(function (h) { if (b[i][es].indexOf(h) === -1) malas.push(h); });
        });
      });
      if (malas.length) return 'Una traducción del club no lleva ' + malas[0] + '. Escríbelo tal cual, entre llaves, donde tenga que ir.';
    }
    if (k === 'horario') {
      var todas = b.manana.concat(b.tarde);
      for (var j = 0; j < todas.length; j++) {
        if (!RE_HORA.test(todas[j])) return 'La hora «' + todas[j] + '» no es válida. Escríbela así: 09:30.';
      }
    }
    if (k === 'datos') {
      var nSellos = Number(b.club.sellos);
      if (!(nSellos >= 3 && nSellos <= 20 && Math.floor(nSellos) === nSellos)) return 'Los sellos de la tarjeta del club van de 3 a 20.';
      for (var z = 0; z < b.zonas.length; z++) {
        if (!texto(b.zonas[z].nombre)) return 'Hay una zona sin nombre (la ' + (z + 1) + 'ª). Escríbelo o quita la zona.';
      }
    }
    if (k === 'datos' && texto(b.email) && texto(b.email).indexOf('@') < 1) {
      return 'Revisa el email: parece que le falta la @.';
    }
    if (k === 'datos') {
      var nif = texto(b.legal.nif).toUpperCase().replace(/[\s.-]/g, '');
      if (nif && !RE_NIF.test(nif)) return 'Revisa el NIF o CIF de los datos legales: por ejemplo 12345678Z o B12345678.';
      if (texto(b.legal.email) && texto(b.legal.email).indexOf('@') < 1) return 'Revisa el email para temas de privacidad: parece que le falta la @.';
    }
    return '';
  }

  function guardar() {
    var ks = clavesActuales();
    if (!ks.length) return Promise.resolve(false);
    // Se guardan las partes con cambios (en la pestaña Carta, la carta y lo mejor del mes)
    var aGuardar = ks.filter(function (k) { return sucio[k]; });
    if (!aGuardar.length) aGuardar = [ks[0]];
    for (var i = 0; i < aGuardar.length; i++) {
      var error = validar(aGuardar[i], borradores[aGuardar[i]] || borrador(aGuardar[i]));
      if (error) { mostrarEstado(error, true); return Promise.resolve(false); }
    }
    guardando = true;
    btnGuardar.disabled = true;
    mostrarEstado('Guardando…');
    return aGuardar.reduce(function (cadena, k) {
      return cadena.then(function () {
        return api('PUT', '/api/contenido/' + k, borradores[k] || borrador(k)).then(function (r) {
          estado[k] = r[k];
          borradores[k] = normalizar(k, clonar(r[k]));
          sucio[k] = false;
        });
      });
    }, Promise.resolve()).then(function () {
      guardando = false;
      var arriba = cuerpo.scrollTop;
      pintarPanel();
      cuerpo.scrollTop = arriba;
      pintarTodo();
      mostrarEstado('Guardado. Ya se ve en la web. Si quieres deshacerlo, está en «Historial».');
      return true;
    }).catch(function (err) {
      guardando = false;
      btnGuardar.disabled = false;
      if (!sesionCaducada(err)) mostrarEstado(err.message, true);
      return false;
    });
  }
  btnGuardar.addEventListener('click', guardar);
  btnDescartar.addEventListener('click', function () {
    var ks = clavesActuales();
    if (!ks.length) return;
    ks.forEach(function (k) { sucio[k] = false; borradores[k] = null; });
    pintarPanel();
    mostrarEstado('Cambios descartados.');
  });

  /* Fotos, GIF y vídeos: se preparan en el navegador y se suben */
  var MAX_VIDEO_MB = 30;
  var MAX_VIDEO_SEG = 30;
  function reducirImagen(file) {
    return new Promise(function (resolve) {
      // GIF (puede ser animado) tal cual; el resto se pasa a JPG más ligero si el navegador sabe abrirlo
      if (file.type === 'image/gif' || file.type === 'image/svg+xml') { resolve(file); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var max = 1800;
          var w = img.naturalWidth, h = img.naturalHeight;
          var k = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.round(w * k); c.height = Math.round(h * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (bl) {
            URL.revokeObjectURL(url);
            var nativo = /^image\/(jpeg|png|webp)$/.test(file.type);
            resolve(bl && (!nativo || bl.size < file.size) ? bl : file);
          }, 'image/jpeg', 0.82);
        } catch (e) { URL.revokeObjectURL(url); resolve(file); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  function revisarVideo(file) {
    return new Promise(function (resolve, reject) {
      if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
        reject(new Error('El vídeo pesa ' + Math.round(file.size / 1048576) + ' MB y el máximo son ' + MAX_VIDEO_MB + ' MB. Recórtalo a unos segundos.'));
        return;
      }
      var url = URL.createObjectURL(file);
      var v = document.createElement('video');
      var listo = function (dur) { URL.revokeObjectURL(url); clearTimeout(reloj); resolve(dur); };
      var reloj = setTimeout(function () { listo(0); }, 6000);
      v.preload = 'metadata';
      v.muted = true;
      v.onloadedmetadata = function () {
        var d = v.duration;
        if (isFinite(d) && d > MAX_VIDEO_SEG + 0.5) {
          URL.revokeObjectURL(url); clearTimeout(reloj);
          reject(new Error('El vídeo dura ' + Math.round(d) + ' segundos y el máximo son ' + MAX_VIDEO_SEG + '. Recórtalo antes de subirlo.'));
          return;
        }
        listo(d);
      };
      // Si este navegador no sabe leerlo (por ejemplo HEVC en Chrome), se sube igual y el servidor avisa
      v.onerror = function () { listo(0); };
      v.src = url;
    });
  }
  /* Subida con barra de progreso (los vídeos tardan) */
  function enviarArchivo(blob, alAvanzar, destino) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('POST', destino || '/api/fotos');
      x.setRequestHeader('X-Requested-With', 'sono');
      x.setRequestHeader('Content-Type', blob.type || 'application/octet-stream');
      x.withCredentials = true;
      x.upload.onprogress = function (e) { if (e.lengthComputable) alAvanzar(e.loaded / e.total); };
      x.onload = function () {
        var j = {};
        try { j = JSON.parse(x.responseText || '{}'); } catch (e) { j = {}; }
        if (x.status >= 200 && x.status < 300) { resolve(j); return; }
        var mensaje = j.error;
        if (!mensaje && x.status === 413) mensaje = 'El archivo es demasiado grande para el servidor. Prueba con uno más ligero.';
        var err = new Error(mensaje || 'No se ha podido subir (error ' + x.status + '). Inténtalo de nuevo.');
        err.status = x.status;
        reject(err);
      };
      x.onerror = function () {
        var err = new Error('No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.');
        err.status = 0;
        reject(err);
      };
      x.send(blob);
    });
  }
  function subirFoto(file, alTerminar, conVideo) {
    var video = /^video\//.test(file.type) || /\.(mp4|mov|m4v|webm)$/i.test(file.name || '');
    if (video && !conVideo) { mostrarEstado('Aquí solo van fotos. Los vídeos se ponen en los productos de la carta.', true); return; }
    var nombre = video ? 'vídeo' : (file.type === 'image/gif' ? 'GIF' : 'foto');
    mostrarEstado('Preparando ' + (nombre === 'foto' ? 'la foto' : 'el ' + nombre) + '…');
    var aviso = '';
    (video ? revisarVideo(file).then(function () { return file; }) : reducirImagen(file)).then(function (blob) {
      return enviarArchivo(blob, function (k) { mostrarEstado('Subiendo ' + (nombre === 'foto' ? 'la foto' : 'el ' + nombre) + '… ' + Math.round(k * 100) + ' %'); });
    }).then(function (r) {
      aviso = r.aviso || '';
      alTerminar(r.id);
      clavesActuales().forEach(function (k) { sucio[k] = true; });
      pintarPanel();
      return guardar();
    }).then(function (ok) {
      if (ok && aviso) mostrarEstado(aviso, true);
    }).catch(function (err) {
      if (!sesionCaducada(err)) mostrarEstado(err.message, true);
    });
  }

  /* ---------- Escena: la taza se llena al bajar ----------
     Va justo después de la portada. El dibujo se queda fijo en el centro mientras
     se recorre «.escena__recorrido». p va de 0 (taza vacía) a 1 (café listo):
       0,00–0,33  la cafetera sirve el café (60 ml)
       0,33–0,66  la misma cafetera añade la leche (hasta 220 ml)
       0,66–0,90  y después la espuma (hasta 250 ml)
       0,90–1,00  sale el vapor y aparece el corazón en la espuma
     Siempre es la misma cafetera, con el mismo tamaño.
     Sin JavaScript, o con «reducir movimiento», se ve la taza ya llena. */
  (function () {
    var escena = $('escena');
    var fijo = $('escena-fijo');
    if (!escena || !fijo) return;
    var recorrido = escena.querySelector('.escena__recorrido');
    var raizHtml = document.documentElement;
    var cabecera = $('cabecera');
    var capas = { cafe: $('capa-cafe'), leche: $('capa-leche'), espuma: $('capa-espuma') };
    var superficie = $('superficie');
    var ondas = $('ondas');
    var onda1 = $('onda-1');
    var onda2 = $('onda-2');
    var corazon = $('corazon');
    var chorros = { cafe: $('chorro-cafe'), leche: $('chorro-leche'), espuma: $('chorro-espuma') };
    var cafetera = $('cafetera');
    var vapor = $('escena-vapor');
    var pasos = [$('paso-1'), $('paso-2'), $('paso-3')];
    var barras = pasos.map(function (li) { return li.querySelector('.escena__barra > span'); });
    var textoEl = $('escena-texto');
    var mlEl = $('escena-ml');
    var PICO = { x: 300, y: 74 };     // pico de la cafetera (en el dibujo)
    var ESCALA = 1.15;                // tamaño de la cafetera: no cambia en toda la escena
    var reducido = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

    function entre(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function tramo(p, a, b) { return entre((p - a) / (b - a), 0, 1); }
    function suave(x) { return x * x * (3 - 2 * x); }

    // Ancho del cuenco de la taza a cada altura (curva del dibujo, en coordenadas de la taza)
    function bez(s, a, b, c, d) { var u = 1 - s; return u * u * u * a + 3 * u * u * s * b + 3 * u * s * s * c + s * s * s * d; }
    var perfil = [];
    for (var i = 0; i <= 80; i++) {
      var s = i / 80;
      perfil.push({ y: bez(s, 262, 334, 366, 366), m: 210 - bez(s, 118, 118, 160, 210) });
    }
    function mitadAncho(y) {
      for (var j = 1; j < perfil.length; j++) {
        if (perfil[j].y >= y) {
          var a = perfil[j - 1], b = perfil[j];
          var k = (y - a.y) / ((b.y - a.y) || 1);
          return Math.max(0, a.m + (b.m - a.m) * k - 2);
        }
      }
      return 0;
    }
    function nivelY(f) { return 363 - f * 95; }             // f: 0 fondo de la taza, 1 borde
    function enDibujoY(y) { return 1.4 * y - 136.8; }       // de la taza al dibujo completo
    // Zona del líquido por debajo del borde delantero de su superficie
    function capa(y) {
      var m = mitadAncho(y);
      if (m < 0.5) return '';
      var r = (m * 0.196).toFixed(2);
      return 'M' + (210 - m).toFixed(2) + ' ' + y.toFixed(2) + ' A' + m.toFixed(2) + ' ' + r + ' 0 0 0 ' +
        (210 + m).toFixed(2) + ' ' + y.toFixed(2) + ' L' + (210 + m).toFixed(2) + ' 380 L' + (210 - m).toFixed(2) + ' 380 Z';
    }
    function elipse(el, y, factor) {
      var m = mitadAncho(y) * (factor || 1);
      el.setAttribute('cy', y.toFixed(2));
      el.setAttribute('rx', m.toFixed(2));
      el.setAttribute('ry', (m * 0.196).toFixed(2));
    }

    var ultimoTexto = '';
    var ultimoMl = -1;
    var ultimoTipo = '';
    function pintar(p) {
      var tCafe = tramo(p, 0.06, 0.29);
      var tLeche = tramo(p, 0.41, 0.65);
      var tEspuma = tramo(p, 0.67, 0.85);
      var fCafe = 0.3 * tCafe;
      var fLeche = fCafe + 0.55 * tLeche;
      var fEspuma = fLeche + 0.1 * tEspuma;
      var yCafe = nivelY(fCafe), yLeche = nivelY(fLeche), yEspuma = nivelY(fEspuma);
      capas.cafe.setAttribute('d', capa(yCafe));
      capas.leche.setAttribute('d', capa(yLeche));
      capas.espuma.setAttribute('d', capa(yEspuma));

      // Superficie que se ve desde arriba, del color de la capa de encima
      var tipo = tEspuma > 0 ? 'espuma' : tLeche > 0 ? 'leche' : 'cafe';
      if (tipo !== ultimoTipo) { superficie.setAttribute('class', 'superficie es-' + tipo); ultimoTipo = tipo; }
      elipse(superficie, yEspuma);
      superficie.style.opacity = fEspuma > 0.004 ? '1' : '0';

      // La cafetera se inclina para servir el café, se endereza un momento,
      // vuelve a inclinarse para la leche y la espuma, y al final desaparece
      var inclinaCafe = suave(tramo(p, 0, 0.05)) - suave(tramo(p, 0.28, 0.33));
      var inclinaLeche = suave(tramo(p, 0.36, 0.4)) - suave(tramo(p, 0.86, 0.91));
      var giro = -18 - 40 * Math.max(inclinaCafe, inclinaLeche);
      cafetera.setAttribute('transform', 'translate(' + PICO.x + ' ' + PICO.y + ') rotate(' + giro.toFixed(2) + ') scale(' + ESCALA + ')');
      cafetera.setAttribute('opacity', (1 - tramo(p, 0.91, 0.95)).toFixed(3));

      // Chorros: del pico a la superficie, solo mientras se sirve
      var fondo = enDibujoY(yEspuma) + 1;
      var sirviendo = false;
      function chorro(el, desde, hasta) {
        var visible = p > desde && p < hasta;
        if (visible) sirviendo = true;
        var largo = visible ? (fondo - PICO.y) * tramo(p, desde, desde + 0.025) : 0;
        el.setAttribute('height', Math.max(0, largo).toFixed(2));
      }
      chorro(chorros.cafe, 0.04, 0.29);
      chorro(chorros.leche, 0.39, 0.655);
      chorro(chorros.espuma, 0.66, 0.855);
      ondas.classList.toggle('sirviendo', sirviendo && fEspuma > 0.02);
      elipse(onda1, yEspuma, 0.8);
      elipse(onda2, yEspuma, 0.8);

      // Al final: corazón en la espuma y vapor
      corazon.setAttribute('transform', 'translate(0 ' + (yEspuma - 264).toFixed(2) + ') ' +
        'translate(210 264) scale(' + (0.75 + 0.25 * tramo(p, 0.88, 0.96)).toFixed(3) + ') translate(-210 -264)');
      corazon.style.opacity = tramo(p, 0.88, 0.95).toFixed(3);
      vapor.style.opacity = tramo(p, 0.9, 0.97).toFixed(3);

      // Pasos y texto de abajo
      var avance = [tCafe, tLeche, tEspuma];
      var actual = p < 0.33 ? 0 : p < 0.66 ? 1 : p < 0.9 ? 2 : 3;
      barras.forEach(function (b, n) { b.style.setProperty('--t', avance[n].toFixed(3)); });
      pasos.forEach(function (li, n) {
        li.classList.toggle('activo', n === actual && p > 0.02);
        li.classList.toggle('hecho', avance[n] >= 1);
      });
      var texto = p < 0.03 ? 'Baja para servirte un café ↓'
        : actual === 0 ? 'Primero, el café recién hecho'
        : actual === 1 ? 'Después, leche cremosa'
        : actual === 2 ? 'Y una capa fina de espuma'
        : 'Tu café con leche, listo';
      if (texto !== ultimoTexto) { textoEl.textContent = texto; ultimoTexto = texto; }
      var ml = Math.round(60 * tCafe + 160 * tLeche + 30 * tEspuma);
      if (ml !== ultimoMl) { mlEl.textContent = ml + ' ml'; ultimoMl = ml; }
    }

    // El dibujo queda centrado en el hueco que deja la cabecera
    function colocar() {
      var alto = cabecera ? cabecera.offsetHeight : 0;
      var hueco = window.innerHeight - alto - fijo.offsetHeight;
      fijo.style.top = Math.round(alto + Math.max(0, hueco / 2)) + 'px';
    }
    function progreso() {
      var arriba = parseFloat(fijo.style.top) || 0;
      var r = recorrido.getBoundingClientRect();
      if (!r.height) return 1;
      return entre((arriba + fijo.offsetHeight - r.top) / r.height, 0, 1);
    }
    function activa() { return !reducido.matches && window.innerHeight >= 520; }

    var pendiente = false;
    function alMover() {
      if (pendiente || !raizHtml.classList.contains('escena-activa')) return;
      pendiente = true;
      requestAnimationFrame(function () { pendiente = false; pintar(progreso()); });
    }
    function iniciar() {
      if (activa()) {
        raizHtml.classList.add('escena-activa');
        colocar();
        pintar(progreso());
      } else {
        raizHtml.classList.remove('escena-activa');
        fijo.style.top = '';
        pintar(1);
      }
    }
    window.addEventListener('scroll', alMover, { passive: true });
    // En el móvil la barra del navegador cambia el alto al bajar: eso no recoloca el dibujo
    var ultimoAncho = window.innerWidth;
    var ultimoAlto = window.innerHeight;
    window.addEventListener('resize', function () {
      if (window.innerWidth === ultimoAncho && Math.abs(window.innerHeight - ultimoAlto) < 120) return;
      ultimoAncho = window.innerWidth;
      ultimoAlto = window.innerHeight;
      iniciar();
    });
    if (reducido.addEventListener) reducido.addEventListener('change', iniciar);
    else if (reducido.addListener) reducido.addListener(iniciar);
    iniciar();
  })();

  /* ---------- Soñito: el asistente de la web ----------
     Responde al momento con la información que ya tiene la web (horario, dirección, carta, alérgenos,
     reservas, pedidos y club). No usa IA ni servicios externos y no guarda lo que se escribe. */
  (function () {
    var caja = $('asistente');
    if (!caja) return;
    var boton = $('asistente-abrir');
    var panel = $('asistente-panel');
    var lista = $('asistente-mensajes');
    var chips = $('asistente-chips');
    var form = $('asistente-form');
    var entrada = $('asistente-texto');
    var empezado = false;
    var tactil = window.matchMedia && window.matchMedia('(hover: none)').matches;

    function ajustes() {
      var a = (estado.datos && estado.datos.asistente) || {};
      return { activo: a.activo !== false, nombre: texto(a.nombre) || 'Soñito' };
    }
    function norm(s) { return sinAcentos(s).replace(/[¿?¡!.,;:()«»"']/g, ' ').replace(/\s+/g, ' ').trim(); }

    /* ---- Mensajes ---- */
    function burbuja(quien, partes, acciones) {
      var m = el('div', 'asistente__msg asistente__msg--' + quien);
      if (quien === 'yo' && escrito) m.setAttribute('translate', 'no');
      var b = el('div', 'asistente__burbuja');
      (Array.isArray(partes) ? partes : [partes]).forEach(function (p) {
        if (!p) return;
        b.appendChild(typeof p === 'string' ? el('p', null, p) : p);
      });
      m.appendChild(b);
      if (acciones && acciones.length) {
        var fila = el('div', 'asistente__acciones');
        acciones.forEach(function (a) { if (a) fila.appendChild(a); });
        m.appendChild(fila);
      }
      lista.appendChild(m);
      lista.scrollTop = lista.scrollHeight;
      return m;
    }
    function responder(r) {
      if (sinMovimiento) { burbuja('bot', r.partes, r.acciones); return; }
      var espera = burbuja('bot', [(function () { var e = el('span', 'asistente__escribiendo'); e.setAttribute('aria-label', 'Escribiendo'); e.appendChild(el('span')); e.appendChild(el('span')); e.appendChild(el('span')); return e; })()]);
      setTimeout(function () { espera.remove(); burbuja('bot', r.partes, r.acciones); }, 420);
    }
    function accion(t, alPulsar) {
      var b = el('button', 'asistente__accion', t);
      b.type = 'button';
      b.addEventListener('click', alPulsar);
      return b;
    }
    function enlace(t, url, fuera) {
      var a = el('a', 'asistente__accion', t);
      a.href = url;
      if (fuera) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    }
    function nota(t) { return el('p', 'asistente__nota', t); }
    function listaHtml(items) {
      var ul = el('ul');
      items.forEach(function (i) { ul.appendChild(el('li', null, i)); });
      return ul;
    }
    function irA(id) {
      cerrarPanel();
      var s = $(id);
      if (s && !s.hidden && getComputedStyle(s).display !== 'none') s.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: 'start' });
      else location.href = ruta('/#' + id);
    }

    /* ---- Respuestas ---- */
    function contacto(intro) {
      var d = estado.datos || {};
      var acc = enlacesRedes(d).filter(function (r) { return r.id !== 'instagram'; }).map(function (r) {
        return enlace(r.id === 'llamar' ? 'Llamar' : r.nombre, r.url, !r.mismaVentana);
      });
      if (texto(d.email)) acc.push(enlace('Email', 'mailto:' + texto(d.email)));
      acc.push(accion('Escribirnos aquí', function () { irA('contacto'); }));
      return { partes: [intro || 'Claro, aquí tienes cómo hablar con nosotros:'], acciones: acc };
    }
    function horario() {
      var h = estado.horario || {};
      var dias = Array.isArray(h.dias) ? h.dias.filter(function (x) { return x && texto(x.texto); }) : [];
      if (!dias.length) return contacto('Todavía no tenemos el horario publicado. Si quieres, pregúntanos directamente:');
      var hoy = DIAS_SEMANA[(new Date().getDay() + 6) % 7];
      var deHoy = dias.filter(function (x) { return x.dia === hoy; })[0];
      return {
        partes: [deHoy ? t('Hoy, {dia}: {horario}.', { dia: IDIOMA === 'en' ? tr(hoy) : tr(hoy).toLowerCase(), horario: texto(deHoy.texto) }) : 'Este es nuestro horario:',
          listaHtml(dias.map(function (x) { return tr(x.dia) + ': ' + texto(x.texto); }))],
        acciones: [accion('Reservar mesa', function () { preguntar('Reservar mesa'); })]
      };
    }
    function donde() {
      var dir = texto((estado.datos || {}).direccion);
      if (!dir) return contacto('La dirección está aún por confirmar. Mientras, puedes preguntarnos:');
      return {
        partes: [t('Estamos en {direccion}. ¡Te esperamos!', { direccion: dir })],
        acciones: [enlace('Cómo llegar', 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('SOÑO ' + dir), true)]
      };
    }
    function llevar() {
      var d = estado.datos || {};
      if (d.paraLlevar === false) return contacto('Ahora mismo no hacemos pedidos para llevar por la web. Si quieres, pregúntanos:');
      return {
        partes: [d.domicilio !== false
          ? 'Haz tu pedido en la web y pásate a recogerlo, o te lo llevamos a casa. Se paga al recogerlo o al recibirlo.'
          : 'Haz tu pedido en la web y pásate a recogerlo cuando esté listo. Se paga al recogerlo.'],
        acciones: [accion('Hacer un pedido', function () { irA('llevar'); })]
      };
    }
    function enlaceCarta() {
      if (cartaAparte() && !enPaginaCarta) return enlace('Ver la carta', ruta('/carta'));
      return accion('Ver la carta', function () { irA('carta'); });
    }
    function carta() {
      var n = productos().length;
      return {
        partes: [n ? t('Tenemos {n} cosas ricas en la carta. Toca cualquier producto para ver la descripción y los alérgenos.', { n: n }) : 'La carta está en preparación.',
          'También puedes preguntarme por uno: «¿cuánto cuesta el capuchino?»'],
        acciones: [enlaceCarta()]
      };
    }
    function verProducto(p) {
      return accion(t('Ver {nombre}', { nombre: p.nombre }), function () {
        cerrarPanel();
        var i = productos().indexOf(p);
        if (i >= 0) { mostrarProducto(i); abrir(modalProducto); }
      });
    }
    function nombresAlergenos(ids) {
      return ALERGENOS.filter(function (a) { return ids.indexOf(a.id) !== -1; }).map(function (a) { return tr(a.nombre).toLowerCase(); });
    }
    function producto(p, alergenos) {
      var lleva = Array.isArray(p.alergenos) ? p.alergenos : [];
      var partes = [p.nombre + ': ' + precioBonito(p.precio) + '.'];
      if (texto(p.desc)) partes.push(texto(p.desc));
      if (alergenos.length) {
        var si = alergenos.filter(function (a) { return lleva.indexOf(a) !== -1; });
        partes.push(si.length ? t('Ojo: lleva {lista}.', { lista: nombresAlergenos(si).join(', ') }) : t('No lleva {lista} según la carta.', { lista: nombresAlergenos(alergenos).join(t(' ni ')) }));
      } else {
        partes.push(lleva.length ? t('Alérgenos: {lista}.', { lista: nombresAlergenos(lleva).join(', ') }) : 'No tiene alérgenos marcados en la carta.');
      }
      partes.push(nota('Si tienes una alergia, díselo también a quien te atienda.'));
      return { partes: partes, acciones: [verProducto(p)] };
    }
    function sinAlergenos(ids) {
      var nombres = nombresAlergenos(ids);
      var aptos = productos().filter(function (p) {
        var lleva = Array.isArray(p.alergenos) ? p.alergenos : [];
        return !ids.some(function (a) { return lleva.indexOf(a) !== -1; });
      });
      if (!aptos.length) return contacto(t('Según la carta, ahora mismo todo lleva {lista}. Pregúntanos y vemos qué podemos hacer:', { lista: nombres.join(t(' o ')) }));
      var muestra = aptos.slice(0, 8).map(function (p) { return p.nombre + ' · ' + precioBonito(p.precio); });
      return {
        partes: [t('Sin {lista} tienes:', { lista: nombres.join(t(' ni ')) }), listaHtml(muestra),
          aptos.length > 8 ? t('Y {n} más en la carta.', { n: aptos.length - 8 }) : '',
          nota('Es lo que marca la carta. Si tienes una alergia, díselo también a quien te atienda.')],
        acciones: [enlaceCarta()]
      };
    }
    function alergenosGeneral() {
      return {
        partes: ['En la carta, cada producto lleva sus alérgenos: toca uno para verlos. Dime cuál te preocupa y te digo qué puedes tomar.'],
        acciones: [accion('Sin gluten', function () { preguntar('Sin gluten'); }), accion('Sin lactosa', function () { preguntar('Sin lactosa'); }),
          accion('Sin frutos secos', function () { preguntar('Sin frutos secos'); }), accion('Sin huevo', function () { preguntar('Sin huevo'); })]
      };
    }
    function clubInfo() {
      var c = ajustesClub();
      if (!c.activo) return { partes: ['Ahora mismo el club de desayunos no está en marcha. ¡Muy pronto!'] };
      return {
        partes: [t('Hazte socio gratis del Club SOÑO: cada desayuno es un sello y con {n} sellos te llevas {premio}. Solo tienes que enseñar el QR de tu tarjeta al pedir.', { n: c.sellos, premio: c.premio })],
        acciones: [socio ? accion('Ver mi tarjeta', function () { cerrarPanel(); abrirTarjeta(); })
          : accion('Unirme al club', function () { cerrarPanel(); abrirAccesoClub('alta'); })]
      };
    }
    function empleo() {
      if (!empleoActivo()) return contacto('Ahora mismo no estamos buscando a nadie, pero gracias por pensar en nosotros. Si quieres, escríbenos:');
      return {
        partes: ['¡Qué bien que quieras trabajar en SOÑO! Mándanos tu currículum desde la web: en «Escríbenos», elige «Trabaja con nosotros». Si encaja, te escribimos.'],
        acciones: [accion('Mandar mi currículum', function () { cerrarPanel(); irAEmpleo(); })]
      };
    }
    function mesInfo() {
      var lista = mesActivo() ? destacadosMes() : [];
      if (!lista.length) return carta();
      return {
        partes: ['Este mes te recomendamos:', listaHtml(lista.map(function (d) { return d.etiqueta + ': ' + d.nombre + (d.precio ? ' · ' + precioBonito(d.precio) : ''); }))],
        acciones: [cartaAparte() && !enPaginaCarta ? enlace('Ver lo mejor del mes', ruta('/carta#mes')) : accion('Ver lo mejor del mes', function () { irA('mes'); })]
          .concat(lista.filter(function (d) { return d.producto; }).slice(0, 2).map(function (d) { return verProducto(d.producto); }))
      };
    }
    function ayuda(intro) {
      return {
        partes: [intro || 'Te puedo ayudar con el horario, dónde estamos, la carta y los alérgenos, las reservas, los pedidos para llevar y el club. ¿Qué necesitas?'],
        acciones: [accion('Hablar con alguien', function () { preguntar('Hablar con alguien'); })]
      };
    }

    /* ---- Reservar mesa hablando con Soñito ----
       Pregunta lo que falta (personas, día, hora, zona, nombre y teléfono) y entiende frases como
       «mesa para 4 mañana a las 10» en castellano, gallego o inglés. Antes de reservar enseña un
       resumen y solo envía la reserva si se confirma, con la misma API que el formulario. */
    var reserva = null;
    var MAX_PERSONAS = 8;
    var NUMEROS = {
      un: 1, uno: 1, una: 1, unha: 1, one: 1, dos: 2, dous: 2, duas: 2, two: 2, tres: 3, three: 3, cuatro: 4, catro: 4, four: 4,
      cinco: 5, five: 5, seis: 6, six: 6, siete: 7, sete: 7, seven: 7, ocho: 8, oito: 8, eight: 8, nueve: 9, nove: 9, nine: 9,
      diez: 10, dez: 10, ten: 10, once: 11, eleven: 11, doce: 12, twelve: 12, trece: 13, catorce: 14, quince: 15, veinte: 20
    };
    var NUM = '(\\d{1,2}|' + Object.keys(NUMEROS).join('|') + ')';
    function numero(x) { return /^\d+$/.test(x) ? Number(x) : NUMEROS[x]; }
    var SEMANA = [/\b(domingo|sunday)\b/, /\b(lunes|luns|monday)\b/, /\b(martes|tuesday)\b/, /\b(miercoles|mercores|wednesday)\b/,
      /\b(jueves|xoves|thursday)\b/, /\b(viernes|venres|friday)\b/, /\b(sabado|saturday)\b/];
    var MESES = /\b(enero|xaneiro|january|febrero|febreiro|february|marzo|march|abril|april|mayo|maio|may|junio|xuno|june|julio|xullo|july|agosto|august|septiembre|setiembre|setembro|september|octubre|outubro|october|noviembre|novembro|november|diciembre|decembro|december)\b/;
    var MES_NUM = { enero: 0, xaneiro: 0, january: 0, febrero: 1, febreiro: 1, february: 1, marzo: 2, march: 2, abril: 3, april: 3, mayo: 4, maio: 4, may: 4,
      junio: 5, xuno: 5, june: 5, julio: 6, xullo: 6, july: 6, agosto: 7, august: 7, septiembre: 8, setiembre: 8, setembro: 8, september: 8,
      octubre: 9, outubro: 9, october: 9, noviembre: 10, novembro: 10, november: 10, diciembre: 11, decembro: 11, december: 11 };

    function plano(s) {
      return ' ' + sinAcentos(s).replace(/(\d)[.h](\d\d)\b/g, '$1:$2').replace(/[¿?¡!.,;()«»"'“”‘’]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    }
    function quitar(q, m) { return q.slice(0, m.index) + ' ' + q.slice(m.index + m[0].length); }
    function fechaDe(i) { return new Date(fechas[i] + 'T12:00:00'); }
    function mayuscula(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
    function etiquetaDia(i) {
      if (i === 0) return mayuscula(t('hoy'));
      if (i === 1) return mayuscula(t('mañana'));
      var d = fechaDe(i);
      return mayuscula(sinPunto(fCorto.format(d))) + ' ' + d.getDate();
    }
    function horasLibres(i) {
      var h = estado.horario || {};
      var todas = [].concat(Array.isArray(h.manana) ? h.manana : [], Array.isArray(h.tarde) ? h.tarde : [])
        .filter(function (x, n, a) { return RE_HORA.test(x) && a.indexOf(x) === n; }).sort();
      if (i === 0) {
        var ahora = new Date();
        var limite = ahora.getHours() * 60 + ahora.getMinutes() + 10;
        todas = todas.filter(function (x) { return minutos(x) >= limite; });
      }
      return todas;
    }
    function deFranja(x, franja) {
      var h = estado.horario || {};
      var manana = Array.isArray(h.manana) ? h.manana : [];
      return franja === 'manana' ? manana.indexOf(x) !== -1 : manana.indexOf(x) === -1;
    }
    /* Si en el horario ese día pone «Cerrado», no se puede reservar */
    function diaCerrado(i) {
      var nombre = DIAS_SEMANA[(fechaDe(i).getDay() + 6) % 7];
      var d = ((estado.horario && estado.horario.dias) || []).filter(function (x) { return x.dia === nombre; })[0];
      return d && /(cerrad|pechad|closed|descanso)/i.test(d.texto || '') ? nombre : '';
    }

    /* ---- Entender cada dato ---- */
    function sacarFranja(q) {
      var m = /\b(por la manana|de la manana|esta manana|pola mana|da mana|esta mana|in the morning|this morning|morning)\b/.exec(q);
      if (m) return { valor: 'manana', hoy: /esta|this/.test(m[0]), resto: quitar(q, m) };
      m = /\b(por la tarde|de la tarde|esta tarde|pola tarde|da tarde|in the afternoon|this afternoon|this evening|tonight|afternoon|evening)\b/.exec(q);
      if (m) return { valor: 'tarde', hoy: /esta|this|tonight/.test(m[0]), resto: quitar(q, m) };
      return null;
    }
    function sacarHora(q, esperada) {
      var m;
      var res = null;
      if ((m = /\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/.exec(q))) res = { h: +m[1], m: +m[2], ampm: m[3] || '' };
      else if ((m = new RegExp('\\bhalf past ' + NUM + '\\b').exec(q))) res = { h: numero(m[1]), m: 30, ampm: '' };
      else if ((m = new RegExp('\\b(?:a las|a la|as|at|sobre las|hacia las|cara as|arredor das|around|about)\\s+' + NUM + '(?:\\s+(?:y|e|and)\\s+(media|cuarto|a half|half))?(?:\\s*(am|pm|h)\\b)?').exec(q))) {
        res = { h: numero(m[1]), m: m[2] === 'cuarto' ? 15 : m[2] ? 30 : 0, ampm: m[3] === 'h' ? '' : (m[3] || '') };
      } else if ((m = new RegExp('\\b' + NUM + '\\s*(am|pm|h)\\b').exec(q))) res = { h: numero(m[1]), m: 0, ampm: m[2] === 'h' ? '' : m[2] };
      else if ((m = /\b(mediodia|medio dia|midday|noon)\b/.exec(q))) res = { h: 12, m: 0, ampm: '' };
      else if (esperada && (m = new RegExp('^\\s*' + NUM + '(?:\\s+(?:y|e|and)\\s+(media|cuarto))?\\s*$').exec(q))) res = { h: numero(m[1]), m: m[2] === 'cuarto' ? 15 : m[2] ? 30 : 0, ampm: '' };
      if (!res || res.h > 23 || res.m > 59) return null;
      res.resto = quitar(q, m);
      return res;
    }
    /* La hora pedida, entre las libres de ese día: «a las 5» puede ser las 17:00 */
    function resolverHora(pedida, libres) {
      var cand = [];
      if (pedida.ampm === 'pm' && pedida.h < 12) cand = [pedida.h + 12];
      else if (pedida.ampm === 'am') cand = [pedida.h === 12 ? 0 : pedida.h];
      else cand = pedida.h < 12 ? [pedida.h, pedida.h + 12] : [pedida.h];
      var textos = cand.map(function (h) { return dos(h) + ':' + dos(pedida.m); });
      var bien = textos.filter(function (x) { return libres.indexOf(x) !== -1; })[0];
      if (bien) return { hora: bien };
      // La más parecida de las que hay (la que caiga dentro del horario)
      var base = textos.map(minutos);
      var cerca = libres.slice().sort(function (a, b) {
        var da = Math.min.apply(null, base.map(function (x) { return Math.abs(minutos(a) - x); }));
        var db = Math.min.apply(null, base.map(function (x) { return Math.abs(minutos(b) - x); }));
        return da - db;
      });
      var pedidaTexto = textos.filter(function (x) { return minutos(x) >= 7 * 60 && minutos(x) <= 22 * 60; })[0] || textos[0];
      return { noLibre: pedidaTexto, cerca: cerca.slice(0, 4).sort() };
    }
    function sacarDia(q, esperado) {
      var m;
      if ((m = /\b(pasado manana|pasado mana|day after tomorrow)\b/.exec(q))) return { valor: 2, resto: quitar(q, m) };
      if ((m = /\b(hoy|hoxe|today|tonight)\b/.exec(q))) return { valor: 0, resto: quitar(q, m) };
      if ((m = /\b(manana|mana|tomorrow)\b/.exec(q))) return { valor: 1, resto: quitar(q, m) };
      for (var w = 0; w < 7; w++) {
        if ((m = SEMANA[w].exec(q))) {
          for (var i = 0; i < fechas.length; i++) if (fechaDe(i).getDay() === w) return { valor: i, resto: quitar(q, m) };
        }
      }
      var n = null, mes = null;
      if ((m = /\b(\d{1,2})\/(\d{1,2})\b/.exec(q))) { n = +m[1]; mes = +m[2] - 1; }
      else if ((m = new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:de|of)\\s+' + MESES.source.slice(2, -2) + '\\b').exec(q))) { n = +m[1]; mes = MES_NUM[m[2]]; }
      else if ((m = /\b(?:el dia|el|dia|o dia|on the|the)\s+(\d{1,2})(?:st|nd|rd|th)?\b/.exec(q))) n = +m[1];
      else if (esperado && (m = /^\s*(\d{1,2})\s*$/.exec(q))) n = +m[1];
      if (n === null) return null;
      for (var j = 0; j < fechas.length; j++) {
        var d = fechaDe(j);
        if (d.getDate() === n && (mes === null || d.getMonth() === mes)) return { valor: j, resto: quitar(q, m) };
      }
      return { fuera: true, resto: quitar(q, m) };
    }
    function sacarPersonas(q, esperado) {
      var m = new RegExp('\\b(?:para|somos|seremos|imos|vamos a ser|we are|we re|party of|table for|mesa para|for)\\s+' + NUM + '\\b').exec(q) ||
        new RegExp('\\b' + NUM + '\\s+(?:personas?|persoas?|people|persons?|pax|adultos|comensales|of us)\\b').exec(q) ||
        (esperado ? new RegExp('^\\s*' + NUM + '\\s*$').exec(q) : null);
      if (!m) return null;
      return { valor: numero(m[1]), resto: quitar(q, m) };
    }
    var TIPO_PALABRAS = {
      terraza: /\b(terraza|terrace|fuera|fora|outside|outdoors?|exterior)\b/,
      lectura: /\b(lectura|reading|libros|books|leer|ler)\b/,
      barra: /\b(barra|bar|counter)\b/,
      mesas: /\b(interior|dentro|inside|indoors?)\b/
    };
    function sacarZona(q) {
      var zonas = zonasActivas();
      if (!zonas.length) return null;
      if (/\b(donde sea|donde haya sitio|onde haxa sitio|onde sexa|da igual|me da igual|igual me da|cualquiera|calquera|indiferente|anywhere|wherever|no preference|doesnt matter|does not matter|dont mind|don t mind|i don t mind)\b/.test(q)) return { valor: '' };
      var porNombre = zonas.filter(function (z) { var n = plano(z.nombre).trim(); return n && q.indexOf(' ' + n + ' ') !== -1; })[0];
      if (porNombre) return { valor: porNombre.id };
      var tipo = Object.keys(TIPO_PALABRAS).filter(function (k) { return TIPO_PALABRAS[k].test(q); })[0];
      var deTipo = tipo ? zonas.filter(function (z) { return z.tipo === tipo; }) : [];
      return deTipo.length === 1 ? { valor: deTipo[0].id } : null;
    }
    /* Lo que diga el mensaje: personas, día, hora, zona. «esperado» es el dato que se acaba de preguntar
       (así un «4» suelto son personas, una hora o un día según la pregunta) */
    function rellenar(original, esperado) {
      var r = reserva;
      var q = plano(original);
      var antes = JSON.stringify(r);
      var x = sacarFranja(q);
      if (x) { r.franja = x.valor; if (x.hoy) r.dia = 0; q = x.resto; }
      x = sacarHora(q, esperado === 'hora');
      if (x) { r.horaPedida = { h: x.h, m: x.m, ampm: x.ampm }; r.hora = undefined; q = x.resto; }
      x = sacarDia(q, esperado === 'dia');
      if (x) { if (x.fuera) r.diaFuera = true; else r.dia = x.valor; q = x.resto; }
      x = sacarPersonas(q, esperado === 'personas');
      if (x) { r.personas = x.valor; q = x.resto; }
      x = sacarZona(q);
      if (x) r.zona = x.valor;
      return JSON.stringify(r) !== antes;
    }

    /* ---- Preguntar lo que falta ---- */
    function ponerEntrada(paso) {
      entrada.type = paso === 'telefono' ? 'tel' : 'text';
      entrada.setAttribute('autocomplete', paso === 'nombre' ? 'name' : paso === 'telefono' ? 'tel' : 'off');
      entrada.placeholder = paso === 'nombre' ? t('Tu nombre') : paso === 'telefono' ? t('Tu teléfono') : t('Pregúntame algo…');
    }
    /* Botón de respuesta: se ve como si la persona lo hubiera escrito y se desactiva su fila */
    function opcion(etiqueta, alElegir) {
      return accion(etiqueta, function (e) {
        var b = e.currentTarget;
        var fila = b.closest('.asistente__acciones');
        if (fila) fila.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        if (!reserva) return;
        burbuja('yo', b.textContent);
        responder(alElegir() || preguntaReserva());
      });
    }
    function notaPrivacidad() {
      var p = nota('Usamos tu nombre y tu teléfono solo para gestionar la reserva.');
      p.appendChild(document.createTextNode(' '));
      var a = el('a', null, 'Política de privacidad');
      a.href = ruta('/privacidad'); a.target = '_blank'; a.rel = 'noopener';
      p.appendChild(a);
      return p;
    }
    function preguntaReserva(intro) {
      var r = reserva;
      var partes = intro ? [intro] : [];
      function preguntar_(paso, texto, acciones, extra) {
        r.paso = paso;
        ponerEntrada(paso);
        return { partes: partes.concat(texto, extra || []), acciones: acciones };
      }
      // Personas
      if (r.personas > MAX_PERSONAS) {
        reserva = null;
        ponerEntrada();
        return contacto(t('Para más de {n} personas, escríbenos y lo organizamos:', { n: MAX_PERSONAS }));
      }
      if (!(r.personas >= 1)) {
        var nums = [];
        for (var n = 1; n <= MAX_PERSONAS; n++) (function (n) { nums.push(opcion(String(n), function () { r.personas = n; })); })(n);
        return preguntar_('personas', '¿Para cuántas personas?', nums, [nota('Para grupos de más de 8, escríbenos y lo organizamos.')]);
      }
      // Día
      if (r.diaFuera) { r.diaFuera = false; partes.push('Solo puedo reservar para los próximos 7 días.'); }
      if (r.dia !== undefined && diaCerrado(r.dia)) {
        var nombreDia = tr(diaCerrado(r.dia));
        partes.push(t('El {dia} cerramos. ¿Te va bien otro día?', { dia: IDIOMA === 'en' ? nombreDia : nombreDia.toLowerCase() }));
        r.dia = undefined;
      }
      if (r.dia !== undefined && !horasLibres(r.dia).length) {
        partes.push(r.dia === 0 ? 'Para hoy ya no quedan horas libres. ¿Otro día?' : 'Para ese día no quedan horas libres. ¿Otro día?');
        r.dia = undefined;
      }
      if (r.dia === undefined) {
        var botonesDias = [];
        fechas.forEach(function (f, i) {
          if (diaCerrado(i) || !horasLibres(i).length) return;
          botonesDias.push(opcion(etiquetaDia(i), function () { r.dia = i; }));
        });
        if (!botonesDias.length) { reserva = null; ponerEntrada(); return contacto('Ahora mismo no se puede reservar desde la web. Si quieres, pregúntanos:'); }
        var ultima = partes[partes.length - 1];
        return preguntar_('dia', typeof ultima === 'string' && /\?\s*$/.test(ultima) ? '' : '¿Qué día?', botonesDias);
      }
      // Hora
      var libres = horasLibres(r.dia);
      if (r.hora && libres.indexOf(r.hora) === -1) { r.horaPedida = null; partes.push(t('A las {hora} no tenemos mesa ese día.', { hora: r.hora })); r.hora = undefined; }
      if (r.horaPedida) {
        var x = resolverHora(r.horaPedida, libres);
        r.horaPedida = null;
        if (x.hora) r.hora = x.hora;
        else partes.push(t('A las {hora} no tenemos mesa ese día.', { hora: x.noLibre }));
      }
      if (!r.hora) {
        var lista = r.franja ? libres.filter(function (h) { return deFranja(h, r.franja); }) : libres;
        if (!lista.length) lista = libres;
        return preguntar_('hora', '¿A qué hora? Estas son las horas libres:', lista.map(function (h) { return opcion(h, function () { r.hora = h; }); }));
      }
      // Zona (si el local tiene zonas para elegir)
      var zonas = zonasActivas();
      if (r.zona === undefined && zonas.length) {
        return preguntar_('zona', '¿Dónde te gustaría sentarte?', zonas.map(function (z) { return opcion(z.nombre, function () { r.zona = z.id; }); })
          .concat(opcion('Donde haya sitio', function () { r.zona = ''; })));
      }
      if (r.zona && !nombreZona(r.zona)) r.zona = '';
      // Nombre y teléfono
      if (!r.nombre) {
        var sugerido = socio && socio.nombre ? [opcion(socio.nombre, function () { r.nombre = socio.nombre; if (!r.telefono && socio.telefono) r.telefono = socio.telefono; })] : [];
        sugerido.forEach(function (b) { b.setAttribute('translate', 'no'); });
        return preguntar_('nombre', '¿A nombre de quién la pongo?', sugerido);
      }
      if (!r.telefono) return preguntar_('telefono', '¿Y un teléfono por si tenemos que avisarte?', [], [notaPrivacidad()]);
      // Resumen
      r.paso = 'confirmar';
      ponerEntrada();
      var filas = [t('Mesa para {personas}', { personas: textoPersonas(r.personas) }), mayuscula(dias[r.dia]), t('A las {hora}', { hora: r.hora })];
      if (zonas.length) filas.push(t('Zona: {zona}', { zona: r.zona ? nombreZona(r.zona) : t('Donde haya sitio') }));
      filas.push(t('A nombre de {nombre}', { nombre: r.nombre }), t('Teléfono: {tel}', { tel: r.telefono }));
      var resumen = listaHtml(filas);
      resumen.setAttribute('translate', 'no');
      return {
        partes: partes.concat('Te lo resumo:', resumen, '¿La reservo?'),
        acciones: [opcion('Sí, reservar', function () { return enviarReserva(); }), opcion('Cambiar algo', function () { return queCambiar(); }),
          opcion('Cancelar', function () { return cancelarReserva(); })]
      };
    }
    function queCambiar() {
      var r = reserva;
      r.paso = 'cambiar';
      var acc = [
        opcion('Personas', function () { r.personas = undefined; }),
        opcion('Día', function () { r.dia = undefined; }),
        opcion('Hora', function () { r.hora = undefined; r.horaPedida = null; })
      ];
      if (zonasActivas().length) acc.push(opcion('Zona', function () { r.zona = undefined; }));
      acc.push(opcion('Nombre', function () { r.nombre = ''; }), opcion('Teléfono', function () { r.telefono = ''; }));
      return { partes: ['¿Qué quieres cambiar?'], acciones: acc };
    }
    function cancelarReserva() {
      reserva = null;
      ponerEntrada();
      return { partes: ['Vale, la dejo. Si quieres reservar más tarde, aquí estoy.'] };
    }
    function reservar(original) {
      if (!horasLibres(0).length && !horasLibres(1).length && !horasLibres(2).length && !horasLibres(3).length) {
        return contacto('Ahora mismo no se puede reservar desde la web. Si quieres, pregúntanos:');
      }
      reserva = { paso: null, personas: undefined, dia: undefined, hora: undefined, zona: undefined, nombre: '', telefono: '' };
      if (socio && socio.nombre) { reserva.nombre = socio.nombre; if (socio.telefono) reserva.telefono = socio.telefono; }
      if (original) rellenar(original);
      var r = preguntaReserva('¡Claro! Te la reservo yo.');
      if (reserva) r.acciones = (r.acciones || []).concat(accion('Prefiero el formulario', function () { reserva = null; ponerEntrada(); cerrarPanel(); abrir(modalReserva); }));
      return r;
    }
    /* Lo que se escribe mientras se está reservando */
    function pasoReserva(original) {
      var r = reserva;
      var q = plano(original);
      if (/\b(cancelar|cancela|cancel|dejalo|deixao|deixalo|olvidalo|esquece|esqueceo|no quiero|non quero|forget it|never ?mind|stop)\b/.test(q)) return cancelarReserva();
      var p = r.paso;
      if (p === 'confirmar') {
        if (/^ (si|vale|ok|okay|yes|yep|yeah|sure|claro|perfecto|correcto|confirmar|confirmo|confirm|reservar|reserva|reservala|adelante|dale|venga|de acordo|dacordo|go ahead|book it)\b/.test(q)) return enviarReserva();
        if (rellenar(original)) return preguntaReserva('Hecho, lo cambio.');
        if (/\b(no|non|cambiar|cambia|change|modificar|corregir|corrixir)\b/.test(q)) return queCambiar();
      } else if (p === 'nombre' && original.indexOf('?') === -1) {
        var tel = /\+?\d[\d\s-]{7,}\d/.exec(original);
        if (tel && tel[0].replace(/\D/g, '').length >= 9) { r.telefono = tel[0].trim(); original = original.replace(tel[0], ' '); }
        var nom = original.replace(/^\s*(me llamo|soy|a nombre de|mi nombre es|my name is|i am|i'm|it's|its|ch[aá]mome|son|o meu nome [eé]|a nome de|under the name|under)\s+/i, '')
          .replace(/[,.;:]+\s*$/, '').replace(/\s+/g, ' ').trim().slice(0, 60);
        if (nom.length >= 2) { r.nombre = nom; return preguntaReserva(); }
      } else if (p === 'telefono') {
        var digitos = original.replace(/\D/g, '');
        if (digitos.length >= 9 && digitos.length <= 15) { r.telefono = original.replace(/[^\d+\s-]/g, '').trim(); return preguntaReserva(); }
        if (/\d/.test(original)) return preguntaReserva('Revisa el teléfono: necesitamos al menos 9 cifras para avisarte.');
      } else if (p === 'cambiar') {
        if (rellenar(original)) return preguntaReserva('Hecho, lo cambio.');
        var campos = [['personas', /\b(personas?|persoas?|people|gente|cuantos|cantos|how many)\b/], ['dia', /\b(dia|day|fecha|data|date)\b/],
          ['hora', /\b(hora|time)\b/], ['zona', /\b(zona|area|sitio|mesa|table|seat)\b/], ['nombre', /\b(nombre|nome|name)\b/], ['telefono', /\b(telefono|phone|movil|mobil|number|numero)\b/]];
        var campo = campos.filter(function (c) { return c[1].test(q); })[0];
        if (campo) {
          if (campo[0] === 'nombre' || campo[0] === 'telefono') r[campo[0]] = ''; else r[campo[0]] = undefined;
          if (campo[0] === 'hora') r.horaPedida = null;
          return preguntaReserva();
        }
        return queCambiar();
      } else if (p === 'zona') {
        var z = sacarZona(q);
        if (z) { r.zona = z.valor; return preguntaReserva(); }
        if (rellenar(original)) return preguntaReserva();
      } else if (rellenar(original, p)) {
        return preguntaReserva();
      }
      // No era un dato de la reserva: puede ser otra pregunta («¿qué horario tenéis?»)
      var otra = entender(original, true);
      if (otra && !otra.reserva && !otra.desconocida) {
        otra.acciones = (otra.acciones || []).concat(accion('Seguir con la reserva', function () {
          if (reserva) responder(preguntaReserva());
        }));
        return otra;
      }
      return preguntaReserva('No te he entendido.');
    }
    function enviarReserva() {
      var r = reserva;
      if (!r) return null;
      r.paso = 'enviando';
      var inicio = Date.now();
      var datos = { fecha: fechas[r.dia], hora: r.hora, personas: r.personas, zona: r.zona || '', nombre: r.nombre, telefono: r.telefono, notas: '', web: '' };
      api('POST', '/api/reservas', datos).then(function () {
        var zona = r.zona ? nombreZona(r.zona) : '';
        var hecho = zona
          ? t('¡Reservado! Mesa para {personas}, {dia} a las {hora} ({zona}).', { personas: textoPersonas(r.personas), dia: dias[r.dia], hora: r.hora, zona: zona })
          : t('¡Reservado! Mesa para {personas}, {dia} a las {hora}.', { personas: textoPersonas(r.personas), dia: dias[r.dia], hora: r.hora });
        reserva = null;
        ponerEntrada();
        setTimeout(function () {
          burbuja('bot', [hecho, t('Te esperamos, {nombre}.', { nombre: r.nombre.split(' ')[0] }), nota('Si surge cualquier problema, te llamaremos. Para cambiarla o cancelarla, escríbenos.')]);
        }, Math.max(0, 900 - (Date.now() - inicio)));
      }).catch(function (err) {
        setTimeout(function () {
          if (!reserva) return;
          if (/hora|zona/i.test(err.message) && err.status === 400) {
            if (/hora/i.test(err.message)) r.hora = undefined; else r.zona = undefined;
            responder(preguntaReserva(err.message));
            return;
          }
          r.paso = 'confirmar';
          burbuja('bot', [err.message], [opcion('Intentarlo otra vez', function () { return enviarReserva(); }), opcion('Cancelar', function () { return cancelarReserva(); })]);
        }, Math.max(0, 900 - (Date.now() - inicio)));
      });
      return { partes: ['Un momento, te la reservo…'] };
    }

    /* ---- Entender la pregunta ---- */
    /* Palabras en castellano, gallego e inglés */
    var PALABRAS_ALERGENOS = [
      ['gluten', /glute|celiac|celiaq|coeliac|trigo|harina|farina|wheat|flour/],
      ['lacteos', /lactosa|lactose|lacteo|dairy|leche(?! de (avena|soja|almendra|coco|arroz))|leite(?! de (avea|soia|soxa|amendoa|coco|arroz))|milk|queso|queixo|cheese|nata|cream|mantequilla|manteiga|butter/],
      ['huevos', /huevo|\bovos?\b|\beggs?\b/], ['frutos', /frutos secos|fruto seco|froitos secos|froito seco|\bnuts?\b|nuez|nueces|\bnoz|noces|almendra|amendoa|almond|avellana|abelan|hazelnut|pistach|anacardo|cashew|walnut/],
      ['cacahuetes', /cacahuete|cacahuet|peanut|mani\b/], ['soja', /soja|soia|soxa|\bsoy/], ['sesamo', /sesamo|sesame/], ['apio', /apio|celery/], ['mostaza', /mostaza|mostarda|mustard/],
      ['sulfitos', /sulfito|sulphite|sulfite/], ['pescado', /pescado|peixe|\bfish/], ['crustaceos', /crustaceo|marisco|gamba|shellfish|prawn|shrimp/], ['moluscos', /molusco|mollusc/], ['altramuces', /altramuz|chicharo|lupin/]
    ];
    function buscarProducto(q) {
      var mejor = null;
      var puntos = 0;
      var empatados = [];
      productos().forEach(function (p) {
        var nombre = norm(p.nombre);
        if (!nombre) return;
        var n = 0;
        if (q.indexOf(nombre) !== -1) n = 100 + nombre.length;
        else {
          nombre.split(' ').forEach(function (w) {
            if (w.length < 4) return;
            var raiz = w.replace(/(es|s)$/, '');
            if (q.indexOf(w) !== -1 || (raiz.length >= 4 && q.indexOf(raiz) !== -1)) n += w.length;
          });
        }
        if (n > puntos) { puntos = n; mejor = p; empatados = [p]; }
        else if (n === puntos && n > 0) empatados.push(p);
      });
      if (puntos < 5) return null;
      if (puntos < 100 && empatados.length > 1) return { varios: empatados };
      return mejor;
    }
    function entender(original, enReserva) {
      var q = ' ' + norm(original) + ' ';
      if (!q.trim()) return ayuda();
      // Quiere reservar: Soñito se la hace (con lo que ya diga el mensaje: personas, día, hora…)
      var quiereReservar = /(reserv|\bbook|table for|mesa para|una mesa|unha mesa|a table|\d+ (personas|persoas|people)\b)/.test(q);
      if (quiereReservar) return enReserva ? { reserva: true } : reservar(original);
      if (/ (hola|buenas|buenos dias|buenas tardes|ola|boas|bos dias|boas tardes|hello|hi|hey|ey|good morning|good afternoon) /.test(q) && q.trim().split(' ').length <= 3) {
        return ayuda('¡Hola! ☕ ¿En qué te ayudo? Pregúntame por el horario, la carta, los alérgenos, reservas o pedidos.');
      }
      if (/ (gracias|grazas|thanks|thank you|thx|cheers|genial|perfecto|great|perfect|vale|ok|guay) /.test(q) && q.trim().split(' ').length <= 4) return { partes: ['¡A ti! Si necesitas algo más, aquí estoy ☕'] };
      if (/(trabaj|traball|empleo|emprego|curricul| cv |resume|vacante|vacancy|contrat|currela|camarer|waiter|barista|\bjobs?\b|hiring|\bwork (for|with|at)|work here)/.test(q)) return empleo();
      if (/(hablar con|falar con|talk to|speak to|persona|person|human|llamar|chamar|\bcall\b|telefono|phone|whatsapp|contact|email|correo|escribir|escribi|\bwrite\b)/.test(q)) return contacto();
      var p = buscarProducto(q);
      if (p && p.varios) {
        return {
          partes: ['Tenemos varios, ¿cuál te interesa?', listaHtml(p.varios.slice(0, 6).map(function (x) { return x.nombre + ' · ' + precioBonito(x.precio); }))],
          acciones: p.varios.slice(0, 4).map(function (x) { return accion(x.nombre, function () { preguntar(x.nombre); }); })
        };
      }
      var qSin = p ? q.replace(norm(p.nombre), ' ') : q;
      var qLeche = qSin.replace(/(oat|soy|almond|coconut|rice) milk/g, ' ');   // «oat milk» no es leche de vaca
      var ids = PALABRAS_ALERGENOS.filter(function (x) { return x[1].test(x[0] === 'lacteos' ? qLeche : qSin); }).map(function (x) { return x[0]; });
      if (p) return producto(p, ids);
      if (ids.length) return sinAlergenos(ids);
      if (/(del mes|do mes|of the month|recomienda|recomendais|recomendacion|recomenda|recommend|sugerencia|suxestion|suggest|especial|special|novedad|novidade|\bnew\b)/.test(q)) return mesInfo();
      if (/(alerg|allerg|intoleran|celiac|celiaq|coeliac)/.test(q)) return alergenosGeneral();
      if (/(vegan|vegetarian|vexetarian)/.test(q)) return contacto('Eso no lo tenemos marcado en la carta todavía. Pregúntanos y te decimos qué puedes tomar:');
      if (/(horario|hora|abr(is|e|en|ir)|cerr|abierto|aberto|pech|cuando|cando|opening|\bopen\b|close|hours|when)/.test(q)) return horario();
      if (/(donde|onde|where|direcci|enderezo|address|ubica|locat|llegar|chegar|get there|calle|\brua\b|street|mapa|\bmap\b|esta(is|n) )/.test(q)) return donde();
      if (/(\bmesa\b|\btable\b)/.test(q)) return enReserva ? { reserva: true } : reservar(original);
      if (/(llevar|levar|pedido|pedir|\border|takeaway|take away|domicilio|envi|recoger|recoller|deliver|pick up)/.test(q)) return llevar();
      if (/(club|sello|selo|stamp|socio|member|tarjeta|tarxeta|\bcard|premio|reward|puntos|points)/.test(q)) return clubInfo();
      if (/(carta|menu|precio|prezo|price|cuesta|custa|\bcost|cuanto|canto|how much|vale|comer|\beat|desayun|almorz|breakfast|beber|drink|cafe|coffee)/.test(q)) return carta();
      var noSe = contacto('Uy, eso no lo sé 😅. Pregúntame por el horario, la carta, los alérgenos, reservas o pedidos. O habla directamente con nosotros:');
      noSe.desconocida = true;
      return noSe;
    }

    /* ---- Panel ---- */
    var escrito = false;   // lo ha escrito la persona (no es un botón)
    function preguntar(q, aMano) {
      q = String(q || '').trim();
      if (!q) return;
      escrito = !!aMano;
      burbuja('yo', q);
      escrito = false;
      responder(reserva ? pasoReserva(q) : entender(q));
    }
    function pintarChips() {
      chips.innerHTML = '';
      var d = estado.datos || {};
      [['¿Qué horario tenéis?', true], ['¿Dónde estáis?', true], ['Ver la carta', true], ['¿Qué me recomendáis?', mesVisible()], ['Alérgenos', true], ['Reservar mesa', true],
        ['Pedir para llevar', d.paraLlevar !== false], ['El club de desayunos', ajustesClub().activo], ['Hablar con alguien', true]].forEach(function (c) {
        if (!c[1]) return;
        var b = el('button', 'asistente__chip', c[0]);
        b.type = 'button';
        b.addEventListener('click', function () { preguntar(c[0]); });
        chips.appendChild(b);
      });
    }
    function abrirPanel() {
      var a = ajustes();
      $('asistente-nombre').textContent = a.nombre;
      panel.hidden = false;
      caja.classList.add('abierto');
      boton.setAttribute('aria-expanded', 'true');
      boton.setAttribute('aria-label', 'Cerrar el asistente');
      pintarChips();
      if (!empezado) {
        empezado = true;
        burbuja('bot', [t('¡Hola! Soy {nombre}, el ayudante de SOÑO ☕', { nombre: a.nombre }), 'Pregúntame por el horario, la carta o los alérgenos, o dime «reserva mesa para 2 mañana a las 10» y te la reservo. También puedes tocar una de las preguntas de abajo.']);
      }
      if (!tactil) entrada.focus(); else $('asistente-cerrar').focus();
    }
    function cerrarPanel() {
      panel.hidden = true;
      caja.classList.remove('abierto');
      boton.setAttribute('aria-expanded', 'false');
      boton.removeAttribute('aria-label');
    }
    boton.addEventListener('click', function () {
      if (panel.hidden) abrirPanel(); else { cerrarPanel(); }
    });
    $('asistente-cerrar').addEventListener('click', function () { cerrarPanel(); boton.focus(); });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { cerrarPanel(); boton.focus(); } });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = entrada.value;
      entrada.value = '';
      preguntar(q, true);
    });

    /* Se enseña cuando ya se ha elegido en el aviso de cookies (así no se tapan) y si está activo en Ajustes */
    function cookiesElegidas() {
      // cookies.js se carga después de este archivo: se mira cada vez
      try { return !window.sonoCookies || !!window.sonoCookies.eleccion(); } catch (e) { return true; }
    }
    var cookiesListas = false;
    document.addEventListener('sono:cookies', function () { cookiesListas = true; setTimeout(mostrarAsistente, 700); });   // cuando la galleta ya se ha ido
    function mostrarAsistente() {
      var a = ajustes();
      var listas = cookiesListas || cookiesElegidas();
      caja.hidden = !(a.activo && listas && cargado && !sinDatos);
      if (caja.hidden) cerrarPanel();
      $('asistente-etiqueta').textContent = '¿Te ayudo?';
      boton.setAttribute('title', a.nombre);
    }
    mostrarAsistenteGlobal = mostrarAsistente;
  })();

  /* ---------- Menú del móvil ---------- */
  (function () {
    var boton = $('menu-boton');
    var panel = $('menu-movil');
    if (!boton || !panel) return;
    function poner(abierto) {
      boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      boton.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
      panel.hidden = !abierto;
      document.documentElement.classList.toggle('menu-abierto', abierto);
    }
    boton.addEventListener('click', function () { poner(boton.getAttribute('aria-expanded') !== 'true'); });
    // Al tocar cualquier enlace del menú se cierra (y la página baja a esa sección)
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) poner(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { poner(false); boton.focus(); }
    });
    /* En la tableta (o con nombres largos en el menú, la galería, la Ñ del socio…) el menú entero
       puede no caber en la cabecera: entonces se pliega como en el móvil */
    var nav = document.querySelector('.cabecera .menu');
    var ul = nav && nav.querySelector('ul');
    var midiendo = false;
    function medir() {
      midiendo = false;
      if (!ul) return;
      var antes = raiz.classList.contains('menu-justo');
      raiz.classList.remove('menu-justo');
      // El menú va alineado a la derecha: si no cabe, se mete debajo del logo o del botón de reservar
      var m = nav.getBoundingClientRect();
      var logo = $('logo').getBoundingClientRect();
      var acciones = document.querySelector('.cabecera__acciones').getBoundingClientRect();
      var justo = window.innerWidth > 760 && (m.left < logo.right + 16 || m.right > acciones.left - 8 || ul.scrollWidth > nav.clientWidth + 1);
      raiz.classList.toggle('menu-justo', justo);
      if (antes && !justo && window.innerWidth > 760) poner(false);
    }
    ajustarMenu = function () {
      if (midiendo) return;
      midiendo = true;
      requestAnimationFrame(medir);
    };
    var ancho = window.matchMedia('(min-width: 761px)');
    var alCambiar = function () { if (ancho.matches && !raiz.classList.contains('menu-justo')) poner(false); };
    if (ancho.addEventListener) ancho.addEventListener('change', alCambiar); else if (ancho.addListener) ancho.addListener(alCambiar);
    window.addEventListener('resize', ajustarMenu);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarMenu);
    ajustarMenu();
  })();

  /* ---------- Cabecera y aparición suave de los bloques ---------- */
  (function () {
    var cab = $('cabecera');
    if (!('IntersectionObserver' in window)) { cab.classList.add('con-linea'); return; }
    // Línea fina bajo la cabecera en cuanto se baja un poco
    var marca = el('div');
    marca.setAttribute('aria-hidden', 'true');
    marca.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
    document.body.insertBefore(marca, document.body.firstChild);
    new IntersectionObserver(function (e) { cab.classList.toggle('con-linea', !e[0].isIntersecting); }).observe(marca);

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Solo se ocultan los bloques que aún no se ven, así nada parpadea al cargar
    var alto = window.innerHeight;
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        var n = en.target;
        obs.unobserve(n);
        if (n.classList.contains('en-espera')) { n.classList.remove('en-espera'); animarLista(n); }
        else n.classList.add('aparecido');
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-aparece]').forEach(function (n) {
      if (n.getBoundingClientRect().top > alto * 0.92) { n.classList.add('por-aparecer'); obs.observe(n); }
    });
    // Las tarjetas de la carta aún no existen (llegan con los datos): se mira dónde está la sección
    var bajoCarta = $('carta-grupos').getBoundingClientRect().top > alto * 0.92;
    [$('carta-favoritos'), $('carta-grupos')].forEach(function (n) {
      if (bajoCarta) { n.classList.add('en-espera'); obs.observe(n); }
    });
  })();

  /* ---------- Arranque ---------- */
  pintarTodo();
  api('GET', '/api/contenido' + (IDIOMA !== 'es' ? '?idioma=' + IDIOMA : '')).then(function (c) {
    estado = { carta: c.carta, galeria: c.galeria, horario: c.horario, datos: c.datos, textos: c.textos, textosBase: c.textosBase, mes: c.mes, traducciones: c.traducciones };
    cargado = true;
    pintarTodo();
    cargarResenas();
    // Con «#escribir-resena» en la dirección (por ejemplo, un QR en las mesas) se abre la ventana
    if (location.hash === '#escribir-resena') abrirResena();
    // Con «#trabaja» (el enlace del pie, o un cartel con QR) se abre «Trabaja con nosotros»
    if (location.hash === '#trabaja') irAEmpleo();
    if (location.hash === '#panel') { history.replaceState(null, '', location.pathname + location.search); entrarAlPanel(); }
    // Si la carta va en su propia página, un enlace antiguo a «/#carta» lleva allí
    if (location.hash === '#carta' && cartaAparte() && !enPaginaCarta) location.replace(ruta('/carta'));
  }).catch(function () {
    cargado = true;
    sinDatos = true;
    pintarTodo();
    cargarResenas();
  });
  if (location.hash === '#reservar') abrir(modalReserva);

  /* Sesión del socio del club. Con «#tarjeta» en la dirección se abre la tarjeta directamente */
  api('GET', '/api/club/yo').then(function (r) {
    ponerSocio(r.socio || null, r.wallet || null);
  }).catch(function () {
    ponerSocio(null);
  }).then(function () {
    if (location.hash === '#tarjeta' && ajustesClub().activo) {
      if (socio) abrirTarjeta(); else abrirAccesoClub('entrar');
    }
  });
})();
