const params = new URLSearchParams(window.location.search);
if (!params.has("from")) {
  params.set("from", "wax-status");
}
window.location.replace(
  `ski-detail.html${params.size ? `?${params.toString()}` : ""}`,
);
