// Si el navegador guardó una versión anterior de la página, la reemplaza por la publicada.
{
  const actual = document.querySelector('meta[name="version"]').content;
  const actualizar = async () => {
    const r = await fetch("version.json", { cache: "no-store" });
    if (!r.ok) return;
    const { version } = await r.json();
    // Un solo intento por versión, para no recargar sin fin.
    if (version === actual || sessionStorage.getItem("vpc:recarga") === version) return;
    sessionStorage.setItem("vpc:recarga", version);
    await fetch(location.href, { cache: "reload" });  // renueva la copia guardada
    location.reload();
  };
  actualizar().catch(() => { /* sin conexión o almacenamiento bloqueado: sigue con esta versión */ });
}
