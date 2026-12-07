document.getElementById("open").addEventListener("click", () => {
  chrome.tabs.create({ url: "https://www.rekaexam.com/admin/operations/" });
});
