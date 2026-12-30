'use strict';
/* Clubes del torneo de clubes. Nombres de clubes y jugadores son parodias; los escudos son genéricos y salen de los colores del uniforme.
   club(nombre, nivel, 'camiseta manga pantalón medias detalle dorsal', diseño, 'jugadores | arqueros')
   Nivel: 81 o más = favorito. Los cinco primeros jugadores son titulares y el primer arquero tapa de inicio. */

function club(name, level, colors, pat, list) {
  const kit = kitOf(...colors.split(' ').map(c => '#' + c), pat), [players, keepers] = list.split('|'), all = players.split(',').map(p => p.trim());
  const squad = all.slice(0, 5).map(p => { const m = p.match(/^(.*) (\d+)$/); return [m[1], +m[2]]; });
  return { name, level, club: true, kit, flag: { shield: [kit.shirt, kit.trim, pat] }, squad, extra: all.slice(5).join(', ') + ' | ' + keepers };
}
const CLUB_REGIONS = [
  ['ECUADOR', [
    club('BARCELONO SC', 76, 'ffd42e ffd42e 2a2a33 ffd42e 2a2a33 1a1326', 'sash', 'J. SORNOZU 10, O. RIVERU 9, B. OYOLU 11, J. CORTÉZU 19, L. ARCO 8, M. CELIZU 14, D. DÍOZ 5 | J. CONTRERU 1, I. DE LA TORRU 22'),
    club('EMELEKO', 75, '2b6fd0 2b6fd0 f6f6f2 2b6fd0 9a9aa8 ffffff', 'yoke', 'M. BOMBILLU 10, C. CAPWELO 9, F. MALECÚNO 7, J. SAMBORONDU 11, R. GUAYASO 8, A. DURANU 20, T. SALADU 5 | P. ORTIZU 12, G. PUERTU 1'),
    club('LIGA DE KITO', 78, 'f6f6f2 f6f6f2 f6f6f2 f6f6f2 c8323c 26408f', 'yoke', 'A. ARCU 9, G. VILLAMILO 10, L. ALZUGARU 7, C. GRUEZU 8, R. RAMÍROZ 19, M. ESTRADU 11, R. ADEO 4 | A. DOMÍNGUOZ 22, G. VALLU 1'),
    club('INDEP. DEL VALLO', 78, '26304a c8468a 26304a 26304a c8468a ffffff', 'stripes', 'C. SPINELU 9, M. CARABAJU 10, P. MERCADU 8, J. ALCÍVOR 18, R. SCHUNKU 5, E. GUAGUO 11, A. FERNÁNDU 14 | G. VILLARU 1, A. QUINTONO 12'),
    club('AUCAZU', 74, 'ffc21f ffc21f c8323c ffc21f c8323c c8323c', 'hoops', 'E. CHILLOGALO 10, J. GUAMANU 9, P. ORIENTU 7, R. SUREÑU 11, L. QUITUMBO 8, D. RUMICHU 17, F. AMAZONU 4 | H. PAPÁ AUKO 1, B. TARQUINU 12'),
    club('EL NACIONALO', 73, 'd63a3f d63a3f 26408f d63a3f 5fb8e8 ffffff', 'sash', 'C. CRIOLLU 10, M. ATAHUALPO 9, J. ESMERALDU 7, W. CHOTU 11, S. PICHINCHO 8, N. TENIENTU 15, V. CADETU 6 | R. CUARTELU 1, D. TROPO 12'),
    club('DEP. CUENKO', 73, 'c8323c c8323c 2a2a33 c8323c ffc93c ffffff', '', 'L. TOMEBAMBU 10, A. MORLACU 9, P. CAJASU 7, D. AZUAYU 11, C. TURÍ 8, M. BARRANCU 21, G. HORNADU 5 | F. PANAMEÑU 1, I. GUALACEU 12'),
    club('U. CATÓLIKO', 74, '7cc3ea 7cc3ea f6f6f2 7cc3ea 26408f 1a1326', 'yoke', 'I. CAMPANU 10, B. SANTORAL 9, G. CAPILLU 7, T. AULAZU 11, H. BECADU 8, S. TESISU 16, O. APUNTU 3 | E. RECTORU 1, L. DECANU 12'),
    club('ORENSU SC', 73, '1f8a4c 1f8a4c f6f6f2 1f8a4c ffd42e ffffff', 'stripes', 'M. BANANERU 10, A. PASAJU 9, R. MACHALO 7, G. JAMBELU 11, W. ZARUMO 8, D. PIÑASU 5, C. HUAQUILLU 4 | R. SILVU 1, J. PUERTO BOLÍVU 12'),
    club('DELFINU SC', 73, '26408f ffd42e 26408f ffd42e ffd42e ffffff', 'hoops', 'J. MANTEÑU 10, K. MURCIÉLAGU 9, P. TARQUIO 7, B. JOCAYU 11, E. ALFARU 8, N. MONTECRISTU 5, L. UMIÑU 3 | A. CETÁCEU 1, M. BALLENOTU 12'),
  ]],
  ['SUPERLIGA', [
    club('BOKA JUNIORZ', 78, '22397c 22397c 22397c 22397c ffc93c ffffff', 'hoops', 'E. CAVANU 10, L. PAREDEZ 5, E. ZEBALLU 7, M. MERENTIO 16, K. ZENONO 23, M. JIMÉNUZ 9, A. VELASCU 20 | A. MARCHESINO 25, L. BREYO 12'),
    club('RÍVER PLATO', 78, 'f6f6f2 f6f6f2 2a2a33 f6f6f2 d63a3f 1a1326', 'sash', 'J. QUINTERU 10, F. COLIDIU 11, S. DRIUSU 15, G. MONTIELO 29, M. SALASU 7, I. FERNÁNDUZ 26, E. PÉROZ 24 | F. ARMANU 1, J. LEDESMO 25'),
    club('RACINGO', 77, '7cc3ea 7cc3ea 26304a 7cc3ea f6f6f2 1a1326', 'stripes', 'MARAVILLO M. 9, S. SOLARU 28, A. ALMENDRO 32, G. ROJOS 27, J. NARDONU 5, B. ZUCULINU 36, S. SOSU 13 | G. ARIOS 21, F. CAMBESO 25'),
    club('FLAMENGU', 81, 'c8202c c8202c f6f6f2 c8202c 2a2a33 ffffff', 'hoops', 'G. DE ARRASCO 10, PEDROU 9, B. ENRIQUI 27, JORGIÑU 21, G. PLATO 50, S. LINU 16, E. CEBOLIÑU 11 | A. ROSSO 1, M. CUÑAO 25'),
    club('PALMEIRAZ', 80, '1f7a4a 1f7a4a f6f6f2 1f7a4a f6f6f2 ffffff', 'yoke', 'V. ROQUI 9, J. LÓPUZ 42, FELIPI AN. 7, PAULIÑU 10, G. GÓMOZ 15, M. VEIGO 23, A. PEREIRU 5 | WEVERTUN 21, C. MIGUELO 1'),
    club('CORINTHIANO', 78, 'f6f6f2 f6f6f2 2a2a33 f6f6f2 2a2a33 1a1326', 'yoke', 'M. DEPAI 10, Y. ALBERTU 9, R. GARRU 8, A. CARRILLU 19, J. MARTINO 70, M. BIDO 21, BREÑO 14 | H. SOUZO 1, M. DONELO 32'),
    club('PEÑAROLO', 76, 'ffd42e 2a2a33 2a2a33 2a2a33 2a2a33 1a1326', 'stripes', 'L. FERNÁNDOZ 10, M. SILVERU 9, J. CABRERO 11, D. REMEDO 7, E. DARÍAZ 16, P. CARBONERU 8, N. ASERRADU 4 | W. MANYO 1, M. CAMPOZ 25'),
    club('COLO COLU', 76, 'f6f6f2 f6f6f2 2a2a33 f6f6f2 2a2a33 1a1326', '', 'A. VIDOL 23, J. CORREU 9, L. CEPEDO 32, C. ACEVEDU 7, V. PIZARRU 8, M. ISLO 4, E. PAVEZU 13 | F. DE PAULO 12, B. CORTÉZO 1'),
    club('AT. NASIONAL', 77, 'f6f6f2 1f8a4c f6f6f2 f6f6f2 1f8a4c 1f7a4a', 'stripes', 'E. CARDONO 10, A. MORELU 9, M. URIBO 7, M. HINESTROZU 18, J. CAMPUZANU 21, C. ARANGU 8, W. TESILLU 16 | D. OSPINO 1, H. CASTILLU 25'),
    club('ALIANZA LIMO', 75, '26304a 26304a 26304a 26304a f6f6f2 ffffff', 'stripes', 'P. GUERRERU 34, H. BARCUZ 9, K. QUEVEDU 27, E. CASTILLU 15, S. PEÑO 8, M. TRAUCU 21, P. MATUTU 20 | G. VISCARRO 23, A. DUARTU 31'),
  ]],
  ['MÉX. Y EE.UU.', [
    club('INTER MIAMO', 79, 'f2a7c3 f2a7c3 f2a7c3 f2a7c3 2a2a33 1a1326', '', 'L. MESSU 10, L. SUÁROZ 9, R. DE POLL 7, T. SEGOVIO 8, T. AYENDU 21, M. SILVETU 24, N. ALENDO 18 | R. RÍOZ NOVU 34, O. USTARU 19'),
    club('LOS ÁNGELIS FC', 77, '2a2a33 2a2a33 2a2a33 2a2a33 c9a23a f1d58a', 'yoke', 'H. SONG 7, D. BOANGU 99, T. TILLMUN 11, M. DELGADU 8, N. ORDAZU 27, S. PALENCIO 14, E. SEGURU 4 | H. LLORIZ 1, T. HASALO 12'),
    club('AMÉRIKA', 78, 'ffe27a ffe27a 26408f ffe27a 26408f 26408f', 'bolt', 'A. ZENDEJOS 10, B. RODRÍGUOZ 7, H. MARTINU 14, V. DÁVILU 17, E. SÁNCHUZ 28, J. DOS SANTU 6, C. BORJU 26 | L. MALAGUN 1, R. COTU 30'),
    club('CHIVAZ', 76, 'd63a3f 26408f 26408f 26408f f6f6f2 1a1326', 'stripes', 'R. ALVARADU 25, A. PULIDU 9, E. GUTIÉRROZ 11, L. ROMU 7, B. GONZÁLUZ 5, A. SEPÚLVEDO 3, R. REBAÑU 34 | R. RANGELO 1, O. WHALEYU 27'),
    club('TIGREZ', 78, 'ffb52e 2b55b8 2b55b8 ffb52e 2b55b8 26408f', '', 'A. GIÑACU 10, J. BRUNETU 11, D. LAINIZ 16, Á. CORREU 7, N. IBÁÑOZ 9, F. GORRIARU 8, J. AQUINU 27 | N. GUZMÁNO 1, C. RODRÍGO 25'),
    club('MONTERREI', 78, '26304a f6f6f2 26304a 26304a f6f6f2 ffffff', 'stripes', 'S. CANALEZ 10, G. BERTERAMU 7, S. RAMUS 93, J. CORONU 17, L. OCAMPU 11, O. TORRU 8, N. DEOSSU 19 | S. MELO 25, L. CÁRDENUZ 22'),
    club('CRUZ AZULO', 78, '2b55b8 2b55b8 f6f6f2 d63a3f f6f6f2 ffffff', 'yoke', 'A. SEPÚLVIDO 9, C. ROTONDU 29, I. RIVERU 15, C. RODRÍGUIZ 19, J. PARADELU 20, E. LIRU 6, W. DITU 4 | K. MIERU 23, A. GUDIÑU 1'),
    club('TOLUKA', 78, 'c8202c c8202c c8202c c8202c f6f6f2 ffffff', '', 'PAULIÑIO 26, A. VEGU 9, M. RUÍZO 14, J. ANGULU 10, F. ROMERU 5, B. GARCÍO 4, N. CASTRU 8 | L. GARCÍU 1, H. GONZÁLIZ 22'),
    club('PUMAZ', 75, '26304a c9a23a 26304a 26304a c9a23a c9a23a', 'yoke', 'A. CARRASQUILLU 28, G. MARTÍNIZ 9, J. RUVALCABU 17, U. ANTUNU 7, P. QUISPU 27, N. SILVIU 4, R. LÓPIZ 11 | K. NAVOSU 1, P. LARU 13'),
    club('SEATTLO', 76, '3f8a5c 2b5c8a 3f8a5c 2b5c8a 2b5c8a ffffff', '', 'A. ROLDANU 7, J. MORRISU 13, C. ROLDÁNU 11, P. ROTHROKU 14, O. VARGUZ 18, Y. GÓMIZ AN. 28, N. TOLU 5 | S. FREIU 24, A. THOMASU 26'),
  ]],
  ['SUPERLIGA', [
    club('REAL MADRIZ', 84, 'f6f6f2 f6f6f2 f6f6f2 f6f6f2 c9a23a 26304a', 'yoke', 'K. MBAPÚ 10, VINI JUNIO 7, J. BELINGAM 5, F. VALVERDI 8, RODRIGU 11, T. ALEXANDOR 12, A. GULIR 15 | T. CURTUÁ 1, A. LUNINO 13'),
    club('BARSELUNA', 84, '26408f 26408f 26304a 26408f b3203f ffd93b', 'stripes', 'L. YAMIL 10, RAFIÑU 11, R. LEVANDOSKO 9, PEDRU 8, D. OLMU 20, F. DE YONG 21, F. TORROS 7 | J. GARCÍU 13, W. SZCZESNO 25'),
    club('AT. DE MADRIZ', 82, 'd63a3f f6f6f2 26408f d63a3f f6f6f2 26408f', 'stripes', 'J. ALVAROZ 19, A. GRIZMAN 7, A. BAENO 10, A. SORLOZ 9, KOKU 6, P. BARRIOZ 8, G. SIMEONU 20 | J. OBLACK 13, J. MUSSU 1'),
    club('MANCHESTIR SITI', 84, '7cc3ea 7cc3ea f6f6f2 7cc3ea f6f6f2 1a1326', '', 'E. HALAN 9, P. FODIN 47, RODRO 16, B. SILBA 20, R. CHERKU 10, J. DOKO 11, T. REIJNDIR 4 | G. DONARUMO 25, J. TRAFORDO 1'),
    club('MAN. YUNAITED', 81, 'c8202c c8202c f6f6f2 2a2a33 2a2a33 ffffff', 'yoke', 'B. FERNANDOS 8, CUÑO 10, B. MBEUMU 19, B. SESKU 30, AMADU 16, CASEMIRU 18, M. MUNT 7 | S. LAMENZ 31, A. BAYINDUR 1'),
    club('LIVERPUL', 84, 'b3202f b3202f b3202f b3202f f6f6f2 ffffff', '', 'M. SALÁ 11, F. WIRZU 7, D. SOBOSLÁI 8, C. GAKPU 18, V. VAN DAIK 4, A. ISAKO 9, A. MAKALISTIR 10 | ALISSUN 1, G. MAMARDASHVILO 25'),
    club('ARSENALO', 84, 'd63a3f f6f6f2 f6f6f2 d63a3f f6f6f2 ffffff', '', 'B. SAKO 7, D. RAIZ 41, M. ODEGARO 8, V. GIOKERU 14, E. EZU 10, K. HAVERZ 29, L. TROSARDO 19 | D. RAYO 1, KEPU 13'),
    club('CHELSI', 82, '2447a8 2447a8 2447a8 f6f6f2 f6f6f2 ffffff', '', 'C. PALMIR 10, E. FERNANDIZ 8, M. CAICEDU 25, JOAO PEDRU 20, P. NETU 7, R. YAMES 24, L. DELAPO 9 | R. SÁNCHOZ 1, F. JORGENSO 12'),
    club('BAYERNO', 84, 'd0202e d0202e d0202e d0202e f6f6f2 ffffff', 'yoke', 'H. KEIN 9, M. OLISU 17, L. DÍEZ 14, J. MUSIALO 10, J. KIMICK 6, S. GNABRU 7, L. GORETZKO 8 | M. NEUIR 1, J. URBIGU 40'),
    club('PARÍS SAN JERMUN', 85, '26305a 26305a 26305a 26305a d63a3f ffffff', 'sash', 'O. DEMBELU 10, K. KVARATSKELO 7, VITIÑO 17, D. DUÉ 14, A. JAKIMU 2, B. BARCOLU 29, J. NEVESO 87 | L. CHEVALIO 30, M. SAFONO 39'),
    club('JUVENTUZ', 81, 'f6f6f2 f6f6f2 2a2a33 f6f6f2 2a2a33 1a1326', 'stripes', 'K. YILDUZ 10, D. VLAHOVICK 9, J. DAVIT 30, F. CONCEISAU 7, T. KOOPMEINIR 8, W. MAKENY 22, M. LOCATELO 5 | M. DI GREGORIU 16, M. PERINO 1'),
    club('INTER DE MILAM', 83, '2b55b8 2b55b8 2a2a33 2a2a33 2a2a33 ffffff', 'stripes', 'L. MARTÍNUZ 10, H. CALHANOGLO 20, F. DIMARKU 32, M. TURAMO 9, N. BARELO 23, H. MIKITARIO 22, P. SUCICK 8 | Y. SOMIR 1, J. MARTINIZ 13'),
  ]],
].map(([label, teams], i) => ({ label, teams, zone: ['SUDAMÉRICA', 'SUDAMÉRICA', 'NORTEAMÉRICA', 'EUROPA'][i], full: ['ECUADOR', 'SUPERLIGA SUDAMERICANA', 'MÉX. Y EE.UU.', 'SUPERLIGA EUROPEA'][i] }));
for (const [label, zone, list] of MORE_LEAGUES) CLUB_REGIONS.push({ label, zone, full: label, teams: list.split('\n').map(l => l[0] === '=' ? CLUB_REGIONS.slice(0, 4).flatMap(r => r.teams).find(t => t.name === l.slice(1)) : leagueClub(l, zone)) });
const inEurope = lg => CLUB_REGIONS[lg].zone === 'EUROPA'; // de dónde salen los nombres inventados
const CLUBS = [...new Set(CLUB_REGIONS.flatMap(r => r.teams))], ALL_TEAMS = [...TEAMS, ...CLUBS];
const leagueOf = team => team.club ? CLUBS : TEAMS; // cada torneo sortea solo entre los suyos

// Escudo genérico: contorno de escudo con el diseño de la camiseta
function drawShield([base, trim, pat], x, y, w, h) {
  const sw = Math.min(w, Math.round(h * 0.95) | 1), x0 = Math.round(x + (w - sw) / 2), half = sw / 2;
  const span = j => { const v = (j + 0.5) / h; return Math.max(1, Math.round(half * (v < 0.55 ? 1 : Math.sqrt(1 - ((v - 0.55) / 0.5) ** 2)))); }, mid = x0 + (sw >> 1);
  px(INK, x0 - 1, y - 1, sw + 2, 1);
  for (let j = 0; j < h; j++) { const k = Math.min(span(j), (sw >> 1) + 1); px(INK, mid - k, y + j, k * 2 + 1, 1); if (j === h - 1) px(INK, mid - k + 1, y + h, k * 2 - 1, 1); }
  for (let j = 0; j < h; j++) {
    const k = Math.min(span(j), (sw >> 1) + 1) - 1;
    for (let i = -k; i <= k; i++) {
      const on = pat === 'stripes' ? Math.abs(i) % 4 > 1 : pat === 'hoops' ? j % 4 > 1 : pat === 'sash' ? Math.abs(i + (sw >> 1) - j * sw / h) < 1.6 : pat === 'yoke' ? j < h * 0.35 : pat === 'bolt' ? i > 0 : i === 0 || j === Math.floor(h * 0.4);
      px(on ? trim : base, mid + i, y + j, 1, 1);
    }
  }
}
