import Svg, { Path } from 'react-native-svg';

import { coresDoIconeOficial, type LoteriaId } from '../tokens';

type IconProps = { size?: number; color?: string };

/** Ícone do app (spec 5.1), em viewBox 108 com translate(28,28). */
export function IconeDoApp({ size = 108 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 108 108">
      <Path d="M0,0h108v108h-108z" fill="#0F5C7A" />
      <Path d="M37,58h9v16h-9z" fill="#7CC4E0" />
      <Path d="M49.5,48h9v26h-9z" fill="#D7ECF4" />
      <Path d="M62,54h9v20h-9z" fill="#7CC4E0" />
      <Path d="M54,37m-6,0a6,6 0,1 1,12 0a6,6 0,1 1,-12 0" fill="#F5B65A" />
    </Svg>
  );
}

/** Pétala superior esquerda do trevo, em viewBox 32. */
const PETALA = 'M15.5 15.5H6A4.75 4.75 0 0 1 6 6A4.75 4.75 0 0 1 15.5 6Z';

/**
 * Ícone das loterias: trevo de 4 pétalas da Caixa (mesma geometria nas 4, muda a cor).
 * `cor` força uma versão monocromática; sem `loteria` nem `cor`, sai branco.
 */
export function IconeLoteria({ size = 30, loteria, cor }: { size?: number; loteria?: LoteriaId; cor?: string }) {
  const fill = cor ?? (loteria ? coresDoIconeOficial[loteria] : '#FFFFFF');
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      {[0, 90, 180, 270].map((angulo) => (
        <Path
          key={angulo}
          d={PETALA}
          fill={fill}
          fillOpacity={angulo % 180 === 0 ? 1 : 0.5}
          transform={`rotate(${angulo} 16 16)`}
        />
      ))}
    </Svg>
  );
}

function material(d: string) {
  return function MaterialIcon({ size = 24, color = '#000000' }: IconProps) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={d} fill={color} />
      </Svg>
    );
  };
}

export const IconeHome = material('M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z');
export const IconeListAlt = material(
  'M19 5v14H5V5h14m1.1-2H3.9c-.5 0-.9.4-.9.9v16.2c0 .4.4.9.9.9h16.2c.4 0 .9-.5.9-.9V3.9c0-.5-.5-.9-.9-.9zM11 7h6v2h-6V7zm0 4h6v2h-6v-2zm0 4h6v2h-6zM7 7h2v2H7zm0 4h2v2H7zm0 4h2v2H7z',
);
export const IconeSettings = material(
  'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
);
export const IconeArrowBack = material('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z');
export const IconeBarChart = material('M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z');
export const IconeAutoAwesome = material(
  'M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z',
);
export const IconeFilterList = material('M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z');
