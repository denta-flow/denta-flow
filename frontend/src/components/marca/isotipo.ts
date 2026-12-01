/**
 * Isotipo oficial de DentaFlow (C-25), vectorizado de `public/logo-dentaflow.png`: un molar formado por cintas fluidas
 * entrelazadas, con degradé de verde azulado (#0D9488) a turquesa y agua (#2DD4BF, #34D399), sobre un contenedor azul
 * medianoche (#0B132B). Mismo dibujo que `public/favicon.svg`: si cambia uno, cambiar el otro.
 */
export const COLORES_DEL_ISOTIPO = {
  fondo: '#0B132B',
  degradado: ['#0D9488', '#2DD4BF', '#34D399'],
} as const

/** Cintas del molar, en el sistema de coordenadas del dibujo original (viewBox 465 465 1000 1000). */
export const CINTAS_DEL_ISOTIPO = [
  'M640 990C595 890 562 800 590 690 615 605 690 570 775 570 865 570 905 615 960 620 1025 620 1080 570 1160 570 1270 570 1345 660 1345 775 1345 880 1295 950 1272 1035 1245 1130 1252 1235 1200 1310 1172 1355 1150 1362 1130 1362 1092 1362 1080 1310 1065 1245 1046 1172 1035 1145 1010 1112',
  'M836 905C760 930 685 1005 685 1120 685 1230 728 1362 800 1362 840 1362 848 1300 862 1240 886 1140 910 1062 995 1005 1080 955 1180 965 1255 965',
  'M665 752C750 702 850 690 922 742 1002 800 1052 880 1122 880 1202 880 1245 820 1245 765 1245 700 1190 650 1110 657',
  'M990 642C1040 684 1080 720 1126 720',
  'M632 862C672 804 728 798 780 798 860 798 912 868 952 908 982 938 1002 936 1030 940',
  'M790 1236C790 1120 840 1000 940 926',
  'M1140 1236C1152 1180 1166 1150 1112 1076',
] as const
