const SUBJECT_STYLES = {
  "Kỹ thuật số": { ink: "#305c99", paper: "#e6effe", icon: "cpu" },
  "Kinh tế chính trị": { ink: "#97591d", paper: "#fdf0d9", icon: "landmark" },
  "Cấu trúc dữ liệu & giải thuật": { ink: "#6d51a6", paper: "#f0eafa", icon: "network" },
  "Cơ sở dữ liệu": { ink: "#146d67", paper: "#dcf3ef", icon: "database" },
  "Khác": { ink: "#17644f", paper: "#e5f3ec", icon: "book-open" }
};

function subjectOf(setObj) {
  if (!setObj) return "Khác";
  if (setObj.subject && SUBJECT_STYLES[setObj.subject]) return setObj.subject;
  const n = (setObj.name || "").toLowerCase();
  if (n.includes("kỹ thuật số") || n.includes("ky thuat so")) return "Kỹ thuật số";
  if (n.includes("kinh tế chính trị") || n.includes("mác") || n.includes("lênin")) return "Kinh tế chính trị";
  if (n.includes("dsa") || n.includes("cấu trúc dữ liệu") || n.includes("giải thuật")) return "Cấu trúc dữ liệu & giải thuật";
  if (n.includes("cơ sở dữ liệu") || n.includes("csdl") || n.includes("sql")) return "Cơ sở dữ liệu";
  return setObj.subject || "Khác";
}

function subjectMeta(name) {
  return SUBJECT_STYLES[name] || SUBJECT_STYLES["Khác"];
}
