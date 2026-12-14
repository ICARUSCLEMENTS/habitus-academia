/**
 * Lê uma foto escolhida pelo usuário e devolve uma data URL JPEG reduzida (lado maior ≤ maxSize).
 * Mantém o banco temporário leve; com o backend real, o arquivo deve ser enviado para upload.
 */
export function resizeImage(file, maxSize = 480, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Escolha um arquivo de imagem (JPG, PNG ou WebP)."));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error("A imagem passa de 10 MB. Escolha uma foto menor."));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler esta imagem."));
    };
    img.src = url;
  });
}
