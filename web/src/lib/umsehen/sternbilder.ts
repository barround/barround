// Der Sternhimmel zum Umsehen: helle Sterne mit echten Örtern (Stand 2000) und ihre Linien.

/** [Rektaszension in Stunden, Deklination in Grad, Helligkeit] je Stern, dann die Linien als Paare (Stelle in der Liste). */
export const BILDER: Record<string, [[number, number, number][], string]> ={
"Orion":[[[5.919,7.407,.5],[5.419,6.35,1.6],[5.533,-.299,2.2],[5.604,-1.202,1.7],[5.679,-1.943,1.8],[5.796,-9.67,2.1],[5.242,-8.202,.1],[5.585,9.934,3.4]],"01 04 12 23 34 45 26 56 70 71"],
"Großer Wagen":[[[11.062,61.751,1.8],[11.031,56.383,2.4],[11.897,53.695,2.4],[12.257,57.033,3.3],[12.9,55.96,1.8],[13.399,54.925,2.2],[13.792,49.313,1.9]],"01 12 23 30 34 45 56"],
"Kleiner Wagen":[[[2.53,89.264,2],[17.537,86.586,4.3],[16.766,82.037,4.2],[15.734,77.794,4.3],[14.845,74.156,2.1],[15.345,71.834,3],[16.292,75.755,4.6]],"01 12 23 34 45 56 63"],
"Kassiopeia":[[[.153,59.15,2.3],[.675,56.537,2.2],[.945,60.717,2.4],[1.43,60.235,2.7],[1.907,63.67,3.4]],"01 12 23 34"],
"Schwan":[[[20.69,45.28,1.25],[20.37,40.257,2.2],[20.77,33.97,2.5],[19.75,45.131,2.9],[19.938,35.083,3.9],[19.512,27.96,3.1]],"01 12 13 14 45"],
"Leier":[[[18.616,38.784,0],[18.746,37.605,4.3],[18.835,33.363,3.5],[18.982,32.69,3.2],[18.908,36.899,4.2]],"01 12 23 34 41"],
"Adler":[[[19.846,8.868,.8],[19.771,10.613,2.7],[19.922,6.407,3.7],[19.425,3.115,3.4],[19.09,13.863,3],[20.188,-.821,3.2],[19.104,-4.883,3.4]],"01 02 03 34 14 25 36"],
"Löwe":[[[10.139,11.967,1.4],[10.122,16.763,3.5],[10.333,19.842,2.1],[10.278,23.417,3.4],[9.879,26.007,3.9],[9.764,23.774,3],[11.235,20.524,2.6],[11.237,15.43,3.3],[11.818,14.572,2.1]],"01 12 23 34 45 26 67 70 68 78"],
"Zwillinge":[[[7.577,31.888,1.6],[7.755,28.026,1.1],[6.629,16.399,1.9],[7.335,21.982,3.5],[6.732,25.131,3],[6.383,22.514,2.9],[6.248,22.507,3.3],[7.068,20.57,3.9],[7.186,30.245,4.3]],"01 08 84 45 56 13 37 72"],
"Stier":[[[4.599,16.509,.9],[5.438,28.608,1.7],[5.627,21.143,3],[4.478,15.871,3.4],[4.33,15.628,3.7],[4.382,17.543,3.8],[4.477,19.18,3.5],[4.011,12.49,3.5]],"02 03 34 45 56 61 47"],
"Plejaden":[[[3.791,24.105,2.9],[3.747,24.113,3.7],[3.819,24.053,3.6],[3.763,24.368,3.9],[3.772,23.948,4.2],[3.753,24.467,4.3]],"20 03 31 14 40"],
"Fuhrmann":[[[5.278,45.998,.1],[5.992,44.947,1.9],[5.995,37.213,2.6],[5.438,28.608,1.7],[4.95,33.166,2.7],[5.033,43.823,3]],"01 12 23 34 45 50"],
"Großer Hund":[[[6.752,-16.716,-1.5],[6.378,-17.956,2],[7.14,-26.393,1.8],[6.977,-28.972,1.5],[7.402,-29.303,2.4]],"01 02 23 24"],
"Kleiner Hund":[[[7.655,5.225,.4],[7.453,8.289,2.9]],"01"],
"Bärenhüter":[[[14.261,19.182,0],[14.75,27.074,2.4],[15.258,33.315,3.5],[15.032,40.391,3.5],[14.535,38.308,3],[14.531,30.371,3.6],[13.911,18.398,2.7]],"01 12 23 34 45 50 06"],
"Nördliche Krone":[[[15.549,31.359,4.1],[15.464,29.106,3.7],[15.578,26.715,2.2],[15.712,26.296,3.8],[15.827,26.068,4.3],[15.96,26.878,4.1]],"01 12 23 34 45"],
"Skorpion":[[[16.49,-26.432,1],[16.091,-19.805,2.6],[16.006,-22.622,2.3],[15.981,-26.114,2.9],[16.353,-25.593,2.9],[16.598,-28.216,2.8],[16.836,-34.293,2.3]],"12 23 24 40 05 56"],
"Schütze":[[[18.403,-34.385,1.8],[18.35,-29.828,2.7],[18.466,-25.421,2.8],[18.921,-26.297,2],[18.761,-26.991,3.2],[19.116,-27.67,3.3],[19.043,-29.88,2.6],[18.097,-30.424,3]],"01 12 24 41 43 35 56 64 60 07 71"],
"Jungfrau":[[[13.42,-11.161,1],[12.694,-1.449,2.7],[13.036,10.959,2.8],[12.927,3.397,3.4],[12.332,-.667,3.9],[11.845,1.765,3.6],[13.578,-.596,3.4]],"01 13 32 14 45 36 60"],
"Pegasus":[[[23.079,15.205,2.5],[23.063,28.083,2.4],[.22,15.184,2.8],[.14,29.09,2.1],[22.691,10.831,3.4],[22.17,6.198,3.5],[21.736,9.875,2.4]],"01 13 32 20 04 45 56"],
"Andromeda":[[[.14,29.09,2.1],[.655,30.861,3.3],[1.162,35.62,2.1],[2.065,42.33,2.1]],"01 12 23"],
"Perseus":[[[3.405,49.861,1.8],[3.136,40.956,2.1],[3.08,53.506,2.9],[3.715,47.788,3],[3.964,40.01,2.9],[3.902,31.884,2.9]],"20 01 03 34 45"],
"Widder":[[[2.12,23.462,2],[1.911,20.808,2.6],[1.892,19.294,3.9]],"01 12"],
"Fische":[[[23.286,3.282,3.7],[23.666,5.626,4.1],[23.989,6.863,4],[.811,7.585,4.4],[1.049,7.89,4.3],[1.757,9.158,4.3],[2.034,2.764,3.8],[1.525,15.346,3.6],[1.324,27.264,4.7]],"01 12 23 34 45 56 57 78"],
"Krebs":[[[8.975,11.858,4.3],[8.745,18.154,3.9],[8.721,21.469,4.7],[8.778,28.76,4],[8.275,9.186,3.5]],"01 12 23 14"],
"Waage":[[[14.848,-16.042,2.7],[15.283,-9.383,2.6],[15.592,-14.789,3.9],[15.068,-25.282,3.3]],"01 12 20 03"],
"Steinbock":[[[20.301,-12.545,3.6],[20.35,-14.781,3.1],[20.768,-25.271,4.1],[20.864,-26.919,4.1],[21.444,-22.411,3.7],[21.784,-16.127,2.9],[21.668,-16.662,3.7],[21.099,-17.233,4.1]],"01 12 23 34 45 56 67 71"],
"Wassermann":[[[20.795,-9.496,3.8],[21.526,-5.571,2.9],[22.096,-.32,2.9],[22.361,-1.387,3.8],[22.48,-.02,3.7],[22.589,-.118,4],[22.877,-7.58,3.7],[22.911,-15.821,3.3],[22.281,-7.783,4.2]],"01 12 23 34 45 56 67 28"],
"Herkules":[[[17.251,36.809,3.2],[16.715,38.922,3.5],[16.688,31.603,2.8],[17.005,30.926,3.9],[16.504,21.49,2.8],[17.251,24.839,3.1],[17.244,14.39,3.1]],"01 12 23 30 24 35 56"],
"Drache":[[[17.943,51.489,2.2],[17.507,52.301,2.8],[17.537,55.17,4.9],[17.892,56.873,3.7],[19.209,67.662,3.1],[17.146,65.715,3.2],[16.4,61.514,2.7],[16.031,58.565,4],[15.416,58.966,3.3],[14.073,64.376,3.7],[12.558,69.788,3.9],[11.523,69.331,3.8]],"01 12 23 30 34 45 56 67 78 89 9a ab"],
"Kreuz des Südens":[[[12.443,-63.099,.8],[12.795,-59.689,1.3],[12.519,-57.113,1.6],[12.252,-58.749,2.8]],"02 13"],
"Zentaur":[[[14.66,-60.834,-.3],[14.064,-60.373,.6],[13.665,-53.466,2.3],[13.926,-47.288,2.5],[14.111,-36.37,2.1],[13.343,-36.712,2.7],[12.692,-48.96,2.2],[12.139,-50.722,2.6]],"02 12 23 34 35 26 67"],
"Fomalhaut":[[[22.961,-29.622,1.2]],""],"Canopus":[[[6.399,-52.696,-.7]],""],"Achernar":[[[1.629,-57.237,.5]],""]};
/* Namen der Sterne, gleiche Reihenfolge wie oben. Ohne Eigennamen steht der griechische Buchstabe. */
export const NAMEN: Record<string, string[]> = Object.fromEntries(`Orion:Beteigeuze,Bellatrix,Mintaka,Alnilam,Alnitak,Saiph,Rigel,Meissa
Großer Wagen:Dubhe,Merak,Phekda,Megrez,Alioth,Mizar,Alkaid
Kleiner Wagen:Polarstern,Yildun,Epsilon,Zeta,Kochab,Pherkad,Eta
Kassiopeia:Caph,Schedar,Gamma,Ruchbah,Segin
Schwan:Deneb,Sadr,Aljanah,Fawaris,Eta,Albireo
Leier:Wega,Zeta,Sheliak,Sulafat,Delta
Adler:Atair,Tarazed,Alshain,Delta,Okab,Theta,Lambda
Löwe:Regulus,Eta,Algieba,Adhafera,Rasalas,Epsilon,Zosma,Chertan,Denebola
Zwillinge:Kastor,Pollux,Alhena,Wasat,Mebsuta,Tejat,Propus,Mekbuda,Tau
Stier:Aldebaran,Elnath,Tianguan,Theta,Gamma,Delta,Ain,Lambda
Plejaden:Alkyone,Elektra,Atlas,Maia,Merope,Taygeta
Fuhrmann:Capella,Menkalinan,Theta,Elnath,Hassaleh,Almaaz
Großer Hund:Sirius,Mirzam,Wezen,Adhara,Aludra
Kleiner Hund:Prokyon,Gomeisa
Bärenhüter:Arktur,Izar,Delta,Nekkar,Seginus,Rho,Muphrid
Nördliche Krone:Theta,Nusakan,Gemma,Gamma,Delta,Epsilon
Skorpion:Antares,Acrab,Dschubba,Pi,Sigma,Tau,Epsilon
Schütze:Kaus Australis,Kaus Media,Kaus Borealis,Nunki,Phi,Tau,Ascella,Alnasl
Jungfrau:Spica,Porrima,Vindemiatrix,Minelauva,Zaniah,Zavijava,Heze
Pegasus:Markab,Scheat,Algenib,Sirrah,Homam,Biham,Enif
Andromeda:Sirrah,Delta,Mirach,Alamak
Perseus:Mirfak,Algol,Gamma,Delta,Epsilon,Zeta
Widder:Hamal,Sheratan,Mesarthim
Fische:Gamma,Iota,Omega,Delta,Epsilon,Omikron,Alrescha,Eta,Ypsilon
Krebs:Acubens,Asellus Australis,Asellus Borealis,Iota,Tarf
Waage:Zubenelgenubi,Zubeneschamali,Gamma,Sigma
Steinbock:Algedi,Dabih,Psi,Omega,Zeta,Deneb Algedi,Nashira,Theta
Wassermann:Albali,Sadalsuud,Sadalmelik,Sadachbia,Zeta,Eta,Lambda,Skat,Ancha
Herkules:Pi,Eta,Zeta,Epsilon,Kornephoros,Sarin,Rasalgethi
Drache:Eltanin,Rastaban,Kuma,Grumium,Altais,Aldhibah,Eta,Theta,Edasich,Thuban,Kappa,Giausar
Kreuz des Südens:Acrux,Mimosa,Gacrux,Delta
Zentaur:Rigil Kentaurus,Hadar,Epsilon,Zeta,Menkent,Iota,Gamma,Delta`.split("\n").map(z=>{const [n,l]=z.split(":");return [n,l.split(",")]}));
export const GRIECHISCH = new Set("Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Pi Rho Sigma Tau Ypsilon Phi Psi Omega Omikron".split(" "));
/** Aus Mitteleuropa nie zu sehen, darum zählen sie extra. */
export const REISE = ["Kreuz des Südens", "Zentaur"];
/** Sternbilder, die man finden kann; ein einzelner heller Stern zählt nicht. */
export const ANZAHL = Object.values(BILDER).filter((b) => b[1]).length - REISE.length;
export const istBild = (n: unknown): n is string => typeof n === "string" && Object.hasOwn(BILDER, n) && !!BILDER[n][1];
