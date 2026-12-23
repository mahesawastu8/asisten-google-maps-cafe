(() => {
  const btn = document.getElementById("share");
  const status = document.getElementById("share-status");
  if (btn) {
    btn.addEventListener("click", async () => {
      const data = { title: document.title, url: location.href };
      try {
        if (navigator.share) {
          await navigator.share(data);
          return;
        }
        await navigator.clipboard.writeText(location.href);
        status.textContent = "Tautan laporan disalin.";
      } catch (err) {
        if (err && err.name === "AbortError") return;
        status.textContent = "Tidak bisa membagikan otomatis. Salin tautan dari bilah alamat.";
      }
    });
  }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register(document.documentElement.dataset.sw).catch(() => {});
  }
})();
