export function corGrade(): string {
  return document.documentElement.classList.contains('dark') ? '#1C2230' : '#DBE2EE';
}

export function corEixo(): string {
  return document.documentElement.classList.contains('dark') ? '#8A94A6' : '#5A6270';
}

export function corTexto(): string {
  return document.documentElement.classList.contains('dark') ? '#E6E8EB' : '#0F1421';
}

export function tooltipPadrao() {
  return {
    backgroundColor: 'rgba(13, 13, 13, 0.95)',
    borderColor: '#04B2D9',
    borderWidth: 1,
    titleColor: '#04B2D9',
    bodyColor: '#e6e8eb',
  };
}

export const COR_CIANO = '#04B2D9';