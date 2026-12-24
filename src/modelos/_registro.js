const MODELS = { dcmotor: dcmotorModel, multirotor: multirotorModel, fixedwing: fixedwingModel, car: carModel, boat: boatModel, moto: motoModel, inducao: inducaoModel, synrm: synrmModel, pmsm: pmsmModel, bldc: bldcModel, dcfield: dcfieldModel, universal: universalModel, evcar: evcarModel, pack: packModel, eaxle: eaxleModel, wallbox: wallboxModel, conversao: conversaoModel };
function modelOf(machine, choice) { return MODELS[machine.tipo](machine, choice); }

