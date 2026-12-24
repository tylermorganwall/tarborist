"use strict";

// US English hyphenation data, hyph-utf8 (version 2005-05-30).
// Copyright (C) 1990, 2004, 2005 Gerard D.C. Kuiken.
// Copying and distribution of this file, with or without modification,
// are permitted in any medium without royalty provided the copyright
// notice and this notice are preserved.
// Source: https://github.com/hyphenation/tex-hyphen/blob/master/hyph-utf8/tex/generic/hyph-utf8/patterns/tex/hyph-en-us.tex
const commandHyphenation = (() => {
  const englishPatterns = [
    ".ach4 .ad4der .af1t .al3t .am5at .an5c .ang4 .ani5m .ant4 .an3te .anti5s .ar5s .ar4tie .ar4ty .as3c .as1p .as1s .aster5 .atom5 .au1d .av4i .awn4 .ba4g .ba5na",
    ".bas4e .ber4 .be5ra .be3sm .be5sto .bri2 .but4ti .cam4pe .can5c .capa5b .car5ol .ca4t .ce4la .ch4 .chill5i .ci2 .cit5r .co3e .co4r .cor5ner .de4moi .de3o .de3ra .de3ri",
    ".des4c .dictio5 .do4t .du4c .dumb5 .earth5 .eas3i .eb4 .eer4 .eg2 .el5d .el3em .enam3 .en3g .en3s .eq5ui5t .er4ri .es3 .eu3 .eye5 .fes3 .for5mer .ga2 .ge2",
    ".gen3t4 .ge5og .gi5a .gi4b .go4r .hand5i .han5k .he2 .hero5i .hes3 .het3 .hi3b .hi3er .hon5ey .hon3o .hov5 .id4l .idol3 .im3m .im5pin .in1 .in3ci .ine2 .in2k",
    ".in3s .ir5r .is4i .ju3r .la4cy .la4m .lat5er .lath5 .le2 .leg5e .len4 .lep5 .lev1 .li4g .lig5a .li2n .li3o .li4t .mag5a5 .mal5o .man5a .mar5ti .me2 .mer3c",
    ".me5ter .mis1 .mist5i .mon3e .mo3ro .mu5ta .muta5b .ni4c .od2 .odd5 .of5te .or5ato .or3c .or1d .or3t .os3 .os4tl .oth3 .out3 .ped5al .pe5te .pe5tit .pi4e .pio5n",
    ".pi2t .pre3m .ra4c .ran4t .ratio5na .ree2 .re5mit .res2 .re5stat .ri4g .rit5u .ro4q .ros5t .row5d .ru4d .sci3e .self5 .sell5 .se2n .se5rie .sh2 .si2 .sing4 .st4",
    ".sta5bl .sy2 .ta4 .te4 .ten5an .th2 .ti2 .til4 .tim5o5 .ting4 .tin5k .ton4a .to4p .top5i .tou5s .trib5ut .un1a .un3ce .under5 .un1e .un5k .un5o .un3u .up3",
    ".ure3 .us5a .ven4de .ve5ra .wil5i .ye4 4ab. a5bal a5ban abe2 ab5erd abi5a ab5it5ab ab5lat ab5o5liz 4abr ab5rog ab3ul a4car ac5ard ac5aro a5ceou ac1er a5chet",
    "4a2ci a3cie ac1in a3cio ac5rob act5if ac3ul ac4um a2d ad4din ad5er. 2adi a3dia ad3ica adi4er a3dio a3dit a5diu ad4le ad3ow ad5ran ad4su 4adu a3duc",
    "ad5um ae4r aeri4e a2f aff4 a4gab aga4n ag5ell age4o 4ageu ag1i 4ag4l ag1n a2go 3agog ag3oni a5guer ag5ul a4gy a3ha a3he ah4l a3ho ai2",
    "a5ia a3ic. ai5ly a4i4n ain5in ain5o ait5en a1j ak1en al5ab al3ad a4lar 4aldi 2ale al3end a4lenti a5le5o al1i al4ia. ali4e al5lev 4allic 4alm a5log.",
    "a4ly. 4alys 5a5lyst 5alyt 3alyz 4ama am5ab am3ag ama5ra am5asc a4matis a4m5ato am5era am3ic am5if am5ily am1in ami4no a2mo a5mon amor5i amp5en a2n an3age",
    "3analy a3nar an3arc anar4i a3nati 4and ande4s an3dis an1dl an4dow a5nee a3nen an5est. a3neu 2ang ang5ie an1gl a4n1ic a3nies an3i3f an4ime a5nimi a5nine an3io",
    "a3nip an3ish an3it a3niu an4kli 5anniz ano4 an5ot anoth5 an2sa an4sco an4sn an2sp ans3po an4st an4sur antal4 an4tie 4anto an2tr an4tw an3ua an3ul a5nur",
    "4ao apar4 ap5at ap5ero a3pher 4aphi a4pilla ap5illar ap3in ap3ita a3pitu a2pl apoc5 ap5ola apor5i apos3t aps5es a3pu aque5 2a2r ar3act a5rade ar5adis ar3al",
    "a5ramete aran4g ara3p ar4at a5ratio ar5ativ a5rau ar5av4 araw4 arbal4 ar4chan ar5dine ar4dr ar5eas a3ree ar3ent a5ress ar4fi ar4fl ar1i ar5ial ar3ian a3riet ar4im",
    "ar5inat ar3io ar2iz ar2mi ar5o5d a5roni a3roo ar2p ar3q arre4 ar4sa ar2sh 4as. as4ab as3ant ashi4 a5sia. a3sib a3sic 5a5si4t ask3i as4l a4soc as5ph",
    "as4sh as3ten as1tr asur5a a2ta at3abl at5ac at3alo at5ap ate5c at5ech at3ego at3en. at3era ater5n a5terna at3est at5ev 4ath ath5em a5then at4ho ath5om 4ati.",
    "a5tia at5i5b at1ic at3if ation5ar at3itu a4tog a2tom at5omiz a4top a4tos a1tr at5rop at4sk at4tag at5te at4th a2tu at5ua at5ue at3ul at3ura a2ty au4b",
    "augh3 au3gu au4l2 aun5d au3r au5sib aut5en au1th a2va av3ag a5van ave4no av3era av5ern av5ery av1i avi4er av3ig av5oc a1vor 3away aw3i aw4ly aws4",
    "ax4ic ax4id ay5al aye4 ays4 azi4er azz5i 5ba. bad5ger ba4ge bal1a ban5dag ban4e ban3i barbi5 bari4a bas4si 1bat ba4z 2b1b b2be b3ber bbi4na 4b1d",
    "4be. beak4 beat3 4be2d be3da be3de be3di be3gi be5gu 1bel be1li be3lo 4be5m be5nig be5nu 4bes4 be3sp be5str 3bet bet5iz be5tr be3tw be3w be5yo",
    "2bf 4b3h bi2b bi4d 3bie bi5en bi4er 2b3if 1bil bi3liz bina5r4 bin4d bi5net bi3ogr bi5ou bi2t 3bi3tio bi3tr 3bit5ua b5itz b1j bk4 b2l2 blath5",
    "b4le. blen4 5blesp b3lis b4lo blun4t 4b1m 4b3n bne5g 3bod bod3i bo4e bol3ic bom4bi bon4a bon5at 3boo 5bor. 4b1ora bor5d 5bore 5bori 5bos4 b5ota",
    "both5 bo4to bound3 4bp 4brit broth3 2b5s2 bsor4 2bt bt4l b4to b3tr buf4fer bu4ga bu3li bumi4 bu4n bunt4i bu3re bus5ie buss4e 5bust 4buta 3butio",
    "b5uto b1v 4b5w 5by. bys4 1ca cab3in ca1bl cach4 ca5den 4cag4 2c5ah ca3lat cal4la call5in 4calo can5d can4e can4ic can5is can3iz can4ty cany4 ca5per",
    "car5om cast5er cas5tig 4casy ca4th 4cativ cav5al c3c ccha5 cci4a ccompa5 ccon4 ccou3t 2ce. 4ced. 4ceden 3cei 5cel. 3cell 1cen 3cenc 2cen4e 4ceni 3cent",
    "3cep ce5ram 4cesa 3cessi ces5si5b ces5t cet4 c5e4ta cew4 2ch 4ch. 4ch3ab 5chanic ch5a5nis che2 cheap3 4ched che5lo 3chemi ch5ene ch3er. ch3ers 4ch1in 5chine.",
    "ch5iness 5chini 5chio 3chit chi2z 3cho2 ch4ti 1ci 3cia ci2a5b cia5r ci5c 4cier 5cific. 4cii ci4la 3cili 2cim 2cin c4ina 3cinat cin3em c1ing c5ing.",
    "5cino cion4 4cipe ci3ph 4cipic 4cista 4cisti 2c1it cit3iz 5ciz ck1 ck3i 1c4l4 4clar c5laratio 5clare cle4m 4clic clim4 cly4 c5n 1co co5ag coe2",
    "2cog co4gr coi4 co3inc col5i 5colo col3or com5er con4a c4one con3g con5t co3pa cop3ic co4pl 4corb coro3n cos4e cov1 cove4 cow5a coz5e co5zi c1q",
    "cras5t 5crat. 5cratic cre3at 5cred 4c3reta cre4v cri2 cri5f c4rin cris4 5criti cro4pl crop5o cros4e cru4d 4c3s2 2c1t cta4b ct5ang c5tant c2te c3ter c4ticu",
    "ctim3i ctu4r c4tw cud5 c4uf c4ui cu5ity 5culi cul4tis 3cultu cu2ma c3ume cu4mi 3cun cu3pi cu5py cur5a4b cu5ria 1cus cuss4i 3c4ut cu4tie 4c5utiv 4cutr",
    "1cy cze4 1d2a 5da. 2d3a4b dach4 4daf 2dag da2m2 dan3g dard5 dark5 4dary 3dat 4dativ 4dato 5dav4 dav5e 5day d1b d5c d1d4 2de. deaf5",
    "deb5it de4bon decan4 de4cil de5com 2d1ed 4dee. de5if deli4e del5i5q de5lo d4em 5dem. 3demic dem5ic. de5mil de4mons demor5 1den de4nar de3no denti5f de3nu de1p",
    "de3pa depi4 de2pu d3eq d4erh 5derm dern5iz der5s des2 d2es. de1sc de2s5o des3ti de3str de4su de1t de2to de1v dev3il 4dey 4d1f d4ga d3ge4t dg1i",
    "d2gy d1h2 5di. 1d4i3a dia5b di4cam d4ice 3dict 3did 5di3en d1if di3ge di4lato d1in 1dina 3dine. 5dini di5niz 1dio dio5g di4pl dir2 di1re dirt5i",
    "dis1 5disi d4is3t d2iti 1di1v d1j d5k2 4d5la 3dle. 3dled 3dles. 4dless 2d3lo 4d5lu 2dly d1m 4d1n4 1do 3do. do5de 5doe 2d5of d4og do4la",
    "doli4 do5lor dom5iz do3nat doni4 doo3d dop4p d4or 3dos 4d5out do4v 3dox d1p 1dr drag5on 4drai dre4 drea5r 5dren dri4b dril4 dro4p 4drow 5drupli",
    "4dry 2d1s2 ds4p d4sw d4sy d2th 1du d1u1a du2c d1uca duc5er 4duct. 4ducts du5el du4g d3ule dum4be du4n 4dup du4pe d1v d1w d2y 5dyn",
    "dy4se dys5p e1a4b e3act ead1 ead5ie ea4ge ea5ger ea4l eal5er eal3ou eam3er e5and ear3a ear4c ear5es ear4ic ear4il ear5k ear2t eart3e ea5sp e3ass east3",
    "ea2t eat5en eath3i e5atif e4a3tu ea2v eav3en eav5i eav5o 2e1b e4bel. e4bels e4ben e4bit e3br e4cad ecan5c ecca5 e1ce ec5essa ec2i e4cib ec5ificat ec5ifie",
    "ec5ify ec3im eci4t e5cite e4clam e4clus e2col e4comm e4compe e4conc e2cor ec3ora eco5ro e1cr e4crem ec4tan ec4te e1cu e4cul ec3ula 2e2da 4ed3d e4d1er ede4s",
    "4edi e3dia ed3ib ed3ica ed3im ed1it edi5z 4edo e4dol edon2 e4dri e4dul ed5ulo ee2c eed3i ee2f eel3i ee4ly ee2m ee4na ee4p1 ee2s4 eest4 ee4ty",
    "e5ex e1f e4f3ere 1eff e4fic 5efici efil4 e3fine ef5i5nite 3efit efor5es e4fuse. 4egal eger4 eg5ib eg4ic eg5ing e5git5 eg5n e4go. e4gos eg1ul e5gur 5egy",
    "e1h4 eher4 ei2 e5ic ei5d eig2 ei5gl e3imb e3inf e1ing e5inst eir4d eit3e ei3th e5ity e1j e4jud ej5udi eki4n ek4la e1la e4la. e4lac elan4d",
    "el5ativ e4law elaxa4 e3lea el5ebra 5elec e4led el3ega e5len e4l1er e1les el2f el2i e3libe e4l5ic. el3ica e3lier el5igib e5lim e4l3ing e3lio e2lis el5ish e3liv3",
    "4ella el4lab ello4 e5loc el5og el3op. el2sh el4ta e5lud el5ug e4mac e4mag e5man em5ana em5b e1me e2mel e4met em3ica emi4e em5igra em1in2 em5ine em3i3ni",
    "e4mis em5ish e5miss em3iz 5emniz emo4g emoni5o em3pi e4mul em5ula emu3n e3my en5amo e4nant ench4er en3dic e5nea e5nee en3em en5ero en5esi en5est en3etr e3new",
    "en5ics e5nie e5nil e3nio en3ish en3it e5niu 5eniz 4enn 4eno eno4g e4nos en3ov en4sw ent5age 4enthes en3ua en5uf e3ny. 4en3z e5of eo2g e4oi4 e3ol",
    "eop3ar e1or eo3re eo5rol eos4 e4ot eo4to e5out e5ow e2pa e3pai ep5anc e5pel e3pent ep5etitio ephe4 e4pli e1po e4prec ep5reca e4pred ep3reh e3pro e4prob",
    "ep4sh ep5ti5b e4put ep5uta e1q equi3l e4q3ui3s er1a era4b 4erand er3ar 4erati. 2erb er4bl er3ch er4che 2ere. e3real ere5co ere3in er5el. er3emo er5ena er5ence",
    "4erene er3ent ere4q er5ess er3est eret4 er1h er1i e1ria4 5erick e3rien eri4er er3ine e1rio 4erit er4iu eri4v e4riva er3m4 er4nis 4ernit 5erniz er3no 2ero",
    "er5ob e5roc ero4r er1ou er1s er3set ert3er 4ertl er3tw 4eru eru4t 5erwau e1s4a e4sage. e4sages es2c e2sca es5can e3scr es5cu e1s2e e2sec es5ecr es5enc",
    "e4sert. e4serts e4serva 4esh e3sha esh5en e1si e2sic e2sid es5iden es5igna e2s5im es4i4n esis4te esi4u e5skin es4mi e2sol es3olu e2son es5ona e1sp es3per es5pira",
    "es4pre 2ess es4si4b estan4 es3tig es5tim 4es2to e3ston 2estr e5stro estruc5 e2sur es5urr es4w eta4b eten4d e3teo ethod3 et1ic e5tide etin4 eti4no e5tir e5titio",
    "et5itiv 4etn et5ona e3tra e3tre et3ric et5rif et3rog et5ros et3ua et5ym et5z 4eu e5un e3up eu3ro eus4 eute4 euti5l eu5tr eva2p5 e2vas ev5ast e5vea",
    "ev3ell evel3o e5veng even4i ev1er e5verb e1vi ev3id evi4l e4vin evi4v e5voc e5vu e1wa e4wag e5wee e3wh ewil5 ew3ing e3wit 1exp 5eyc 5eye. eys4",
    "1fa fa3bl fab3r fa4ce 4fag fain4 fall5e 4fa4ma fam5is 5far far5th fa3ta fa3the 4fato fault5 4f5b 4fd 4fe. feas4 feath3 fe4b 4feca 5fect 2fed",
    "fe3li fe4mo fen2d fend5e fer1 5ferr fev4 4f1f f4fes f4fie f5fin. f2f5is f4fly f2fy 4fh 1fi fi3a 2f3ic. 4f3ical f3ican 4ficate f3icen fi3cer fic4i",
    "5ficia 5ficie 4fics fi3cu fi5del fight5 fil5i fill5in 4fily 2fin 5fina fin2d5 fi2ne f1in3g fin4n fis4ti f4l2 f5less flin4 flo3re f2ly5 4fm 4fn 1fo",
    "5fon fon4de fon4t fo2r fo5rat for5ay fore5t for4i fort5a fos5 4f5p fra4t f5rea fres5c fri2 fril4 frol5 2f3s 2ft f4to f2ty 3fu fu5el 4fug",
    "fu4min fu5ne fu3ri fusi4 fus4s 4futa 1fy 1ga gaf4 5gal. 3gali ga3lo 2gam ga5met g5amo gan5is ga3niz gani5za 4gano gar5n4 gass4 gath3 4gativ 4gaz",
    "g3b gd4 2ge. 2ged geez4 gel4in ge5lis ge5liz 4gely 1gen ge4nat ge5niz 4geno 4geny 1geo ge3om g4ery 5gesi geth5 4geto ge4ty ge4v 4g1g2 g2ge",
    "g3ger gglu5 ggo4 gh3in gh5out gh4to 5gi. 1gi4a gia5r g1ic 5gicia g4ico gien5 5gies. gil4 g3imen 3g4in. gin5ge 5g4ins 5gio 3gir gir4l g3isl gi4u",
    "5giv 3giz gl2 gla4 glad5i 5glas 1gle gli4b g3lig 3glo glo3r g1m g4my gn4a g4na. gnet4t g1ni g2nin g4nio g1no g4non 1go 3go. gob5",
    "5goe 3g4o4g go3is gon2 4g3o3na gondo5 go3ni 5goo go5riz gor5ou 5gos. gov1 g3p 1gr 4grada g4rai gran2 5graph. g5rapher 5graphic 4graphy 4gray gre4n 4gress.",
    "4grit g4ro gruf4 gs2 g5ste gth3 gu4a 3guard 2gue 5gui5t 3gun 3gus 4gu4t g3w 1gy 2g5y3n gy5ra h3ab4l hach4 hae4m hae4t h5agu ha3la hala3m",
    "ha4m han4ci han4cy 5hand. han4g hang5er hang5o h5a5niz han4k han4te hap3l hap5t ha3ran ha5ras har2d hard3e har4le harp5en har5ter has5s haun4 5haz haz3a h1b",
    "1head 3hear he4can h5ecat h4ed he5do5 he3l4i hel4lis hel4ly h5elo hem4p he2n hena4 hen5at heo5r hep5 h4era hera3p her4ba here5a h3ern h5erou h3ery h1es",
    "he2s5p he4t het4ed heu4 h1f h1h hi5an hi4co high5 h4il2 himer4 h4ina hion4e hi4p hir4l hi3ro hir4p hir4r his3el his4s hith5er hi2v 4hk 4h1l4",
    "hlan4 h2lo hlo3ri 4h1m hmet4 2h1n h5odiz h5ods ho4g hoge4 hol5ar 3hol4e ho4ma home3 hon4a ho5ny 3hood hoon4 hor5at ho5ris hort3e ho5ru hos4e ho5sen",
    "hos1p 1hous house3 hov5el 4h5p 4hr4 hree5 hro5niz hro3po 4h1s2 h4sh h4tar ht1en ht5es h4ty hu4g hu4min hun5ke hun4t hus3t4 hu4t h1w h4wart hy3pe",
    "hy3ph hy2s 2i1a i2al iam4 iam5ete i2an 4ianc ian3i 4ian4t ia5pe iass4 i4ativ ia4tric i4atu ibe4 ib3era ib5ert ib5ia ib3in ib5it. ib5ite i1bl ib3li",
    "i5bo i1br i2b5ri i5bun 4icam 5icap 4icar i4car. i4cara icas5 i4cay iccu4 4iceo 4ich 2ici i5cid ic5ina i2cip ic3ipa i4cly i2c5oc 4i1cr 5icra i4cry",
    "ic4te ictu2 ic4t3ua ic3ula ic4um ic5uo i3cur 2id i4dai id5anc id5d ide3al ide4s i2di id5ian idi4ar i5die id3io idi5ou id1it id5iu i3dle i4dom id3ow",
    "i4dr i2du id5uo 2ie4 ied4e 5ie5ga ield3 ien5a4 ien4e i5enn i3enti i1er. i3esc i1est i3et 4if. if5ero iff5en if4fr 4ific. i3fie i3fl 4ift 2ig",
    "iga5b ig3era ight3i 4igi i3gib ig3il ig3in ig3it i4g4l i2go ig3or ig5ot i5gre igu5i ig1ur i3h 4i5i4 i3j 4ik i1la il3a4b i4lade i2l5am ila5ra",
    "i3leg il1er ilev4 il5f il1i il3ia il2ib il3io il4ist 2ilit il2iz ill5ab 4iln il3oq il4ty il5ur il3v i4mag im3age ima5ry imenta5r 4imet im1i im5ida",
    "imi5le i5mini 4imit im4ni i3mon i2mu im3ula 2in. i4n3au 4inav incel4 in3cer 4ind in5dling 2ine i3nee iner4ar i5ness 4inga 4inge in5gen 4ingi in5gling 4ingo",
    "4ingu 2ini i5ni. i4nia in3io in1is i5nite. 5initio in3ity 4ink 4inl 2inn 2i1no i4no4c ino4s i4not 2ins in3se insur5a 2int. 2in4th in1u i5nus 4iny",
    "2io 4io. ioge4 io2gr i1ol io4m ion3at ion4ery ion3i io5ph ior3i i4os io5th i5oti io4to i4our 2ip ipe4 iphras4 ip3i ip4ic ip4re4 ip3ul i3qua",
    "iq5uef iq3uid iq3ui3t 4ir i1ra ira4b i4rac ird5e ire4de i4ref i4rel4 i4res ir5gi ir1i iri5de ir4is iri3tu 5i5r2iz ir4min iro4g 5iron. ir5ul 2is. is5ag",
    "is3ar isas5 2is1c is3ch 4ise is3er 3isf is5han is3hon ish5op is3ib isi4d i5sis is5itiv 4is4k islan4 4isms i2so iso5mer is1p is2pi is4py 4is1s is4sal",
    "issen4 is4ses is4ta. is1te is1ti ist4ly 4istral i2su is5us 4ita. ita4bi i4tag 4ita5m i3tan i3tat 2ite it3era i5teri it4es 2ith i1ti 4itia 4i2tic it3ica",
    "5i5tick it3ig it5ill i2tim 2itio 4itis i4tism i2t5o5m 4iton i4tram it5ry 4itt it3uat i5tud it3ul 4itz. i1u 2iv iv3ell iv3en. i4v3er. i4vers. iv5il. iv5io",
    "iv1it i5vore iv3o3ro i4v3ot 4i5w ix4o 4iy 4izar izi4 5izont 5ja jac4q ja4p 1je jer5s 4jestie 4jesty jew3 jo4p 5judg 3ka. k3ab k5ag kais4",
    "kal4 k1b k2ed 1kee ke4g ke5li k3en4d k1er kes4 k3est. ke4ty k3f kh4 k1i 5ki. 5k2ic k4ill kilo5 k4im k4in. kin4de k5iness kin4g ki4p",
    "kis4 k5ish kk4 k1l 4kley 4kly k1m k5nes 1k2no ko5r kosh4 k3ou kro5n 4k1s2 k4sc ks4l k4sy k5t k1w lab3ic l4abo laci4 l4ade la3dy",
    "lag4n lam3o 3land lan4dl lan5et lan4te lar4g lar3i las4e la5tan 4lateli 4lativ 4lav la4v4a 2l1b lbin4 4l1c2 lce4 l3ci 2ld l2de ld4ere ld4eri ldi4",
    "ld5is l3dr l4dri le2a le4bi left5 5leg. 5legg le4mat lem5atic 4len. 3lenc 5lene. 1lent le3ph le4pr lera5b ler4e 3lerg 3l4eri l4ero les2 le5sco 5lesq",
    "3less 5less. l3eva lev4er. lev4era lev4ers 3ley 4leye 2lf l5fr 4l1g4 l5ga lgar3 l4ges lgo3 2l3h li4ag li2am liar5iz li4as li4ato li5bi 5licio li4cor",
    "4lics 4lict. l4icu l3icy l3ida lid5er 3lidi lif3er l4iff li4fl 5ligate 3ligh li4gra 3lik 4l4i4l lim4bl lim3i li4mo l4im4p l4ina 1l4ine lin3ea lin3i link5er",
    "li5og 4l4iq lis4p l1it l2it. 5litica l5i5tics liv3er l1iz 4lj lka3 l3kal lka4t l1l l4law l2le l5lea l3lec l3leg l3lel l3le4n l3le4t ll2i l2lin4",
    "l5lina ll4o lloqui5 ll5out l5low 2lm l5met lm3ing l4mod lmon4 2l1n2 3lo. lob5al lo4ci 4lof 3logic l5ogo 3logu lom3er 5long lon4i l3o3niz lood5 5lope.",
    "lop3i l3opm lora4 lo4rato lo5rie lor5ou 5los. los5et 5losophiz 5losophy los4t lo4ta loun5d 2lout 4lov 2lp lpa5b l3pha l5phi lp5ing l3pit l4pl l5pr 4l1r",
    "2l1s2 l4sc l2se l4sie 4lt lt5ag ltane5 l1te lten4 ltera4 lth3i l5ties. ltis4 l1tr ltu2 ltur3a lu5a lu3br luch4 lu3ci lu3en luf4 lu5id lu4ma",
    "5lumi l5umn. 5lumnia lu3o luo3r 4lup luss4 lus3te 1lut l5ven l5vet4 2l1w 1ly 4lya 4lyb ly5me ly3no 2lys4 l5yse 1ma 2mab ma2ca ma5chine ma4cl",
    "mag5in 5magn 2mah maid5 4mald ma3lig ma5lin mal4li mal4ty 5mania man5is man3iz 4map ma5rine. ma5riz mar4ly mar3v ma5sce mas4e mas1t 5mate math3 ma3tis 4matiza",
    "4m1b mba4t5 m5bil m4b3ing mbi4v 4m5c 4me. 2med 4med. 5media me3die m5e5dy me2g mel5on mel4t me2m mem1o3 1men men4a men5ac men4de 4mene men4i mens4",
    "mensu5 3ment men4te me5on m5ersa 2mes 3mesti me4ta met3al me1te me5thi m4etr 5metric me5trie me3try me4v 4m1f 2mh 5mi. mi3a mid4a mid4g mig4 3milia",
    "m5i5lie m4ill min4a 3mind m5inee m4ingl min5gli m5ingly min4t m4inu miot4 m2is mis4er. mis5l mis4ti m5istry 4mith m2iz 4mk 4m1l m1m mma5ry 4m1n mn4a",
    "m4nin mn4o 1mo 4mocr 5mocratiz mo2d1 mo4go mois2 moi5se 4mok mo5lest mo3me mon5et mon5ge moni3a mon4ism mon4ist mo3niz monol4 mo3ny. mo2r 4mora. mos2 mo5sey",
    "mo3sp moth3 m5ouf 3mous mo2v 4m1p mpara5 mpa5rab mpar5i m3pet mphas4 m2pi mpi4a mp5ies m4p1in m5pir mp5is mpo3ri mpos5ite m4pous mpov5 mp4tr m2py 4m3r",
    "4m1s2 m4sh m5si 4mt 1mu mula5r4 5mult multi3 3mum mun2 4mup mu4u 4mw 1na 2n1a2b n4abu 4nac. na4ca n5act nag5er. nak4 na4li na5lia 4nalt",
    "na5mit n2an nanci4 nan4it nank4 nar3c 4nare nar3i nar4l n5arm n4as nas4c nas5ti n2at na3tal nato5miz n2au nau3se 3naut nav4e 4n1b4 ncar5 n4ces. n3cha",
    "n5cheo n5chil n3chis nc1in nc4it ncour5a n1cr n1cu n4dai n5dan n1de nd5est. ndi4b n5d2if n1dit n3diz n5duc ndu4r nd2we 2ne. n3ear ne2b neb3u ne2c",
    "5neck 2ned ne4gat neg5ativ 5nege ne4la nel5iz ne5mi ne4mo 1nen 4nene 3neo ne4po ne2q n1er nera5b n4erar n2ere n4er5i ner4r 1nes 2nes. 4nesp 2nest",
    "4nesw 3netic ne4v n5eve ne4w n3f n4gab n3gel nge4n4e n5gere n3geri ng5ha n3gib ng1in n5git n4gla ngov4 ng5sh n1gu n4gum n2gy 4n1h4 nha4 nhab3",
    "nhe4 3n4ia ni3an ni4ap ni3ba ni4bl ni4d ni5di ni4er ni2fi ni5ficat n5igr nik4 n1im ni3miz n1in 5nine. nin4g ni4o 5nis. nis4ta n2it n4ith 3nitio",
    "n3itor ni3tr n1j 4nk2 n5kero n3ket nk3in n1kl 4n1l n5m nme4 nmet4 4n1n2 nne4 nni3al nni4v nob4l no3ble n5ocl 4n3o2d 3noe 4nog noge4 nois5i",
    "no5l4i 5nologis 3nomic n5o5miz no4mo no3my no4n non4ag non5i n5oniz 4nop 5nop5o5li nor5ab no4rary 4nosc nos4e nos5t no5ta 1nou 3noun nov3el3 nowl3 n1p4 npi4",
    "npre4c n1q n1r nru4 2n1s2 ns5ab nsati4 ns4c n2se n4s3es nsid1 nsig4 n2sl ns3m n4soc ns4pe n5spi nsta5bl n1t nta4b nter3s nt2i n5tib nti4er",
    "nti2f n3tine n4t3ing nti4p ntrol5li nt4s ntu3me nu1a nu4d nu5en nuf4fe n3uin 3nu3it n4um nu1me n5umi 3nu4n n3uo nu3tr n1v2 n1w4 nym4 nyp4 4nz",
    "n3za 4oa oad3 o5a5les oard3 oas4e oast5e oat5i ob3a3b o5bar obe4l o1bi o2bin ob5ing o3br ob3ul o1ce och4 o3chet ocif3 o4cil o4clam o4cod oc3rac",
    "oc5ratiz ocre3 5ocrit octor5a oc3ula o5cure od5ded od3ic odi3o o2do4 odor3 od5uct. od5ucts o4el o5eng o3er oe4ta o3ev o2fi of5ite ofit4t o2g5a5r og5ativ o4gato",
    "o1ge o5gene o5geo o4ger o3gie 1o1gis og3it o4gl o5g2ly 3ogniz o4gro ogu5i 1ogy 2ogyn o1h2 ohab5 oi2 oic3es oi3der oiff4 oig4 oi5let o3ing oint5er",
    "o5ism oi5son oist5en oi3ter o5j 2ok o3ken ok5ie o1la o4lan olass4 ol2d old1e ol3er o3lesc o3let ol4fi ol2i o3lia o3lice ol5id. o3li4f o5lil ol3ing",
    "o5lio o5lis. ol3ish o5lite o5litio o5liv olli4e ol5ogiz olo4r ol5pl ol2t ol3ub ol3ume ol3un o5lus ol2v o2ly om5ah oma5l om5atiz om2be om4bl o2me om3ena",
    "om5erse o4met om5etry o3mia om3ic. om3ica o5mid om1in o5mini 5ommend omo4ge o4mon om3pi ompro5 o2n on1a on4ac o3nan on1c 3oncil 2ond on5do o3nen on5est",
    "on4gu on1ic o3nio on1is o5niu on3key on4odi on3omy on3s onspi4 onspir5a onsu4 onten4 on3t4i ontif5 on5um onva5 oo2 ood5e ood5i oo4k oop3i o3ord oost5",
    "o2pa ope5d op1er 3opera 4operag 2oph o5phan o5pher op3ing o3pit o5pon o4posi o1pr op1u opy5 o1q o1ra o5ra. o4r3ag or5aliz or5ange ore5a o5real or3ei",
    "ore5sh or5est. orew4 or4gu 4o5ria or3ica o5ril or1in o1rio or3ity o3riu or2mi orn2e o5rof or3oug or5pe 3orrh or4se ors5en orst4 or3thi or3thy or4ty o5rum",
    "o1ry os3al os2c os4ce o3scop 4oscopi o5scr os4i4e os5itiv os3ito os3ity osi4u os4l o2so os4pa os4po os2ta o5stati os5til os5tit o4tan otele4g ot3er. ot5ers",
    "o4tes 4oth oth5esi oth3i4 ot3ic. ot5ica o3tice o3tif o3tis oto5s ou2 ou3bl ouch5i ou5et ou4l ounc5er oun2d ou5v ov4en over4ne over3s ov4ert o3vis oviti4",
    "o5v4ol ow3der ow3el ow5est ow1i own5i o4wo oy1a 1pa pa4ca pa4ce pac4t p4ad 5pagan p3agat p4ai pain4 p4al pan4a pan3el pan4ty pa3ny pa1p pa4pu",
    "para5bl par5age par5di 3pare par5el p4a4ri par4is pa2te pa5ter 5pathic pa5thy pa4tric pav4 3pay 4p1b pd4 4pe. 3pe4a pear4l pe2c 2p2ed 3pede 3pedi pedia4",
    "ped4ic p4ee pee4d pek4 pe4la peli4e pe4nan p4enc pen4th pe5on p4era. pera5bl p4erag p4eri peri5st per4mal perme5 p4ern per3o per3ti pe5ru per1v pe2t pe5ten",
    "pe5tiz 4pf 4pg 4ph. phar5i phe3no ph4er ph4es. ph1ic 5phie ph5ing 5phisti 3phiz ph2l 3phob 3phone 5phoni pho4r 4phs ph3t 5phu 1phy pi3a pian4",
    "pi4cie pi4cy p4id p5ida pi3de 5pidi 3piec pi3en pi4grap pi3lo pi2n p4in. pind4 p4ino 3pi1o pion4 p3ith pi5tha pi2tu 2p3k2 1p2l2 3plan plas5t pli3a",
    "pli5er 4plig pli4n ploi4 plu4m plum4b 4p1m 2p3n po4c 5pod. po5em po3et5 5po4g poin2 5point poly5t po4ni po4p 1p4or po4ry 1pos pos1s p4ot po4ta",
    "5poun 4p1p ppa5ra p2pe p4ped p5pel p3pen p3per p3pet ppo5site pr2 pray4e 5preci pre5co pre3em pref5ac pre4la pre3r p3rese 3press pre5ten pre3v 5pri4e prin4t3",
    "pri4s pris3o p3roca prof5it pro3l pros3e pro1t 2p1s2 p2se ps4h p4sib 2p1t pt5a4b p2te p2th pti3m ptu4r p4tw pub3 pue4 puf4 pul3c pu4m pu2n",
    "pur4r 5pus pu2t 5pute put3er pu3tr put4ted put4tin p3w qu2 qua5v 2que. 3quer 3quet 2rab ra3bi rach4e r5acl raf5fi raf4t r2ai ra4lo ram3et r2ami",
    "rane5o ran4ge r4ani ra5no rap3er 3raphy rar5c rare4 rar5ef 4raril r2as ration4 rau4t ra5vai rav3el ra5zie r1b r4bab r4bag rbi2 rbi4f r2bin r5bine rb5ing.",
    "rb4o r1c r2ce rcen4 r3cha rch4er r4ci4b rc4it rcum3 r4dal rd2i rdi4a rdi4er rdin4 rd3ing 2re. re1al re3an re5arr 5reav re4aw r5ebrat rec5oll rec5ompe",
    "re4cre 2r2ed re1de re3dis red5it re4fac re2fe re5fer. re3fi re4fy reg3is re5it re1li re5lu r4en4ta ren4te re1o re5pin re4posi re1pu r1er4 r4eri rero4 re5ru",
    "r4es. re4spi ress5ib res2t re5stal re3str re4ter re4ti4z re3tri reu2 re5uti rev2 re4val rev3el r5ev5er. re5vers re5vert re5vil rev5olu re4wh r1f rfu4 r4fy rg2",
    "rg3er r3get r3gic rgi4n rg3ing r5gis r5git r1gl rgo4n r3gu rh4 4rh. 4rhal ri3a ria4b ri4ag r4ib rib3a ric5as r4ice 4rici 5ricid ri4cie r4ico",
    "rid5er ri3enc ri3ent ri1er ri5et rig5an 5rigi ril3iz 5riman rim5i 3rimo rim4pe r2ina 5rina. rin4d rin4e rin4g ri1o 5riph riph5e ri2pl rip5lic r4iq r2is",
    "r4is. ris4c r3ish ris4p ri3ta3b r5ited. rit5er. rit5ers rit3ic ri2tu rit5ur riv5el riv3et riv3i r3j r3ket rk4le rk4lin r1l rle4 r2led r4lig r4lis rl5ish",
    "r3lo4 r1m rma5c r2me r3men rm5ers rm3ing r4ming. r4mio r3mit r4my r4nar r3nel r4ner r5net r3ney r5nic r1nis4 r3nit r3niv rno4 r4nou r3nu rob3l",
    "r2oc ro3cr ro4e ro1fe ro5fil rok2 ro5ker 5role. rom5ete rom4i rom4p ron4al ron4e ro5n4is ron4ta 1room 5root ro3pel rop3ic ror3i ro5ro ros5per ros4s ro4the",
    "ro4ty ro4va rov5el rox5 r1p r4pea r5pent rp5er. r3pet rp4h4 rp3ing r3po r1r4 rre4c rre4f r4reo rre4st rri4o rri4v rron4 rros4 rrys4 4rs2 r1sa",
    "rsa5ti rs4c r2se r3sec rse4cr rs5er. rs3es rse5v2 r1sh r5sha r1si r4si4b rson3 r1sp r5sw rtach4 r4tag r3teb rten4d rte5o r1ti rt5ib rti4d r4tier",
    "r3tig rtil3i rtil4l r4tily r4tist r4tiv r3tri rtroph4 rt4sh ru3a ru3e4l ru3en ru4gl ru3in rum3pl ru2n runk5 run4ty r5usc ruti5n rv4e rvel4i r3ven rv5er.",
    "r5vest r3vey r3vic rvi4v r3vo r1w ry4c 5rynge ry3t sa2 2s1ab 5sack sac3ri s3act 5sai salar4 sal4m sa5lo sal4t 3sanc san4de s1ap sa5ta 5sa3tio",
    "sat3u sau4 sa5vor 5saw 4s5b scan4t5 sca4p scav5 s4ced 4scei s4ces sch2 s4cho 3s4cie 5scin4d scle5 s4cli scof4 4scopy scour5a s1cu 4s5d 4se. se4a",
    "seas4 sea5w se2c3o 3sect 4s4ed se4d4e s5edl se2g seg3r 5sei se1le 5self 5selv 4seme se4mol sen5at 4senc sen4d s5ened sen5g s5enin 4sentd 4sentl sep3a3",
    "4s1er. s4erl ser4o 4servo s1e4s se5sh ses5t 5se5um 5sev sev3en sew4i 5sex 4s3f 2s3g s2h 2sh. sh1er 5shev sh1in sh3io 3ship shiv5 sho4 sh5old",
    "shon3 shor4 short5 4shw si1b s5icc 3side. 5sides 5sidi si5diz 4signa sil4e 4sily 2s1in s2ina 5sine. s3ing 1sio 5sion sion5a si2r sir5a 1sis 3sitio",
    "5siu 1siv 5siz sk2 4ske s3ket sk5ine sk5ing s1l2 s3lat s2le slith5 2s1m s3ma small3 sman3 smel4 s5men 5smith smol5d4 s1n4 1so so4ce soft3",
    "so4lab sol3d2 so3lic 5solv 3som 3s4on. sona4 son4g s4op 5sophic s5ophiz s5ophy sor5c sor5d 4sov so5vi 2spa 5spai spa4n spen4d 2s5peo 2sper s2phe 3spher",
    "spho5 spil4 sp5ing 4spio s4ply s4pon spor4 4spot squal4l s1r 2ss s1sa ssas3 s2s5c s3sel s5seng s4ses. s5set s1si s4sie ssi4er ss5ily s4sl ss4li",
    "s4sn sspend4 ss2t ssur5a ss5w 2st. s2tag s2tal stam4i 5stand s4ta4p 5stat. s4ted stern5i s5tero ste2w stew5a s3the st2i s4ti. s5tia s1tic 5stick s4tie",
    "s3tif st3ing 5stir s1tle 5stock stom3a 5stone s4top 3store st4r s4trad 5stratu s4tray s4trid 4stry 4st3w s2ty 1su su1al su4b3 su2g3 su5is suit3 s4ul",
    "su2m sum3i su2n su2r 4sv sw2 4swo s4y 4syc 3syl syn5o sy5rin 1ta 3ta. 2tab ta5bles 5taboliz 4taci ta5do 4taf4 tai5lo ta2l ta5la tal5en",
    "tal3i 4talk tal4lis ta5log ta5mo tan4de tanta3 ta5per ta5pl tar4a 4tarc 4tare ta3riz tas4e ta5sy 4tatic ta4tur taun4 tav4 2taw tax4is 2t1b 4tc t4ch",
    "tch5et 4t1d 4te. tead4i 4teat tece4 5tect 2t1ed te5di 1tee teg4 te5ger te5gi 3tel. teli4 5tels te2ma2 tem3at 3tenan 3tenc 3tend 4tenes 1tent ten4tag",
    "1teo te4p te5pe ter3c 5ter3d 1teri ter5ies ter3is teri5za 5ternit ter5v 4tes. 4tess t3ess. teth5e 3teu 3tex 4tey 2t1f 4t1g 2th. than4 th2e 4thea",
    "th3eas the5at the3is 3thet th5ic. th5ica 4thil 5think 4thl th5ode 5thodic 4thoo thor5it tho5riz 2ths 1tia ti4ab ti4ato 2ti2b 4tick t4ico t4ic1u 5tidi 3tien",
    "tif2 ti5fy 2tig 5tigu till5in 1tim 4timp tim5ul 2t1in t2ina 3tine. 3tini 1tio ti5oc tion5ee 5tiq ti3sa 3tise tis4m ti5so tis4p 5tistica ti3tl ti4u",
    "1tiv tiv4a 1tiz ti3za ti3zen 2tl t5la tlan4 3tle. 3tled 3tles. t5let. t5lo 4t1m tme4 2t1n2 1to to3b to5crat 4todo 2tof to2gr to5ic to2ma",
    "tom4b to3my ton4ali to3nat 4tono 4tony to2ra to3rie tor5iz tos2 5tour 4tout to3war 4t1p 1tra tra3b tra5ch traci4 trac4it trac4te tras4 tra5ven trav5es5 tre5f",
    "tre4m trem5i 5tria tri5ces 5tricia 4trics 2trim tri4v tro5mi tron5i 4trony tro5phe tro3sp tro3v tru5i trus4 4t1s2 t4sc tsh4 t4sw 4t3t2 t4tes t5to ttu4",
    "1tu tu1a tu3ar tu4bi tud2 4tue 4tuf4 5tu3i 3tum tu4nis 2t3up. 3ture 5turi tur3is tur5o tu5ry 3tus 4tv tw4 4t1wa twis4 4two 1ty 4tya",
    "2tyl type3 ty5ph 4tz tz4e 4uab uac4 ua5na uan4i uar5ant uar2d uar3i uar3t u1at uav4 ub4e u4bel u3ber u4bero u1b4i u4b5ing u3ble. u3ca uci4b",
    "uc4it ucle3 u3cr u3cu u4cy ud5d ud3er ud5est udev4 u1dic ud3ied ud3ies ud5is u5dit u4don ud4si u4du u4ene uens4 uen4te uer4il 3ufa u3fl ugh3en",
    "ug5in 2ui2 uil5iz ui4n u1ing uir4m uita4 uiv3 uiv4er. u5j 4uk u1la ula5b u5lati ulch4 5ulche ul3der ul4e u1len ul4gi ul2i u5lia ul3ing ul5ish",
    "ul4lar ul4li4b ul4lis 4ul3m u1l4o 4uls uls5es ul1ti ultra3 4ultu u3lu ul5ul ul5v um5ab um4bi um4bly u1mi u4m3ing umor5o um2p unat4 u2ne un4er u1ni",
    "un4im u2nin un5ish uni3v un3s4 un4sw unt3ab un4ter. un4tes unu4 un5y un5z u4ors u5os u1ou u1pe uper5s u5pia up3ing u3pl up3p upport5 upt5ib uptu4",
    "u1ra 4ura. u4rag u4ras ur4be urc4 ur1d ure5at ur4fer ur4fr u3rif uri4fic ur1in u3rio u1rit ur3iz ur2l url5ing. ur4no uros4 ur4pe ur4pi urs5er ur5tes",
    "ur3the urti4 ur4tie u3ru 2us u5sad u5san us4ap usc2 us3ci use5a u5sia u3sic us4lin us1p us5sl us5tere us1tr u2su usur4 uta4b u3tat 4ute. 4utel",
    "4uten uten4i 4u1t2i uti5liz u3tine ut3ing ution5a u4tis 5u5tiz u4t1l ut5of uto5g uto5matic u5ton u4tou uts4 u3u uu4m u1v2 uxu3 uz4e 1va 5va. 2v1a4b",
    "vac5il vac3u vag4 va4ge va5lie val5o val1u va5mo va5niz va5pi var5ied 3vat 4ve. 4ved veg3 v3el. vel3li ve4lo v4ely ven3om v5enue v4erd 5vere. v4erel",
    "v3eren ver5enc v4eres ver3ie vermi4n 3verse ver3th v4e2s 4ves. ves4te ve4te vet3er ve4ty vi5ali 5vian 5vide. 5vided 4v3iden 5vides 5vidi v3if vi5gn vik4 2vil",
    "5vilit v3i3liz v1in 4vi4na v2inc vin5d 4ving vio3l v3io4r vi1ou vi4p vi5ro vis3it vi3so vi3su 4viti vit3r 4vity 3viv 5vo. voi4 3vok vo4la v5ole",
    "5volt 3volv vom5i vor5ab vori4 vo4ry vo4ta 4votee 4vv4 v4y w5abl 2wac wa5ger wag5o wait5 w5al. wam4 war4t was4t wa1te wa5ver w1b wea5rie weath3",
    "wed4n weet3 wee5v wel4l w1er west3 w3ev whi4 wi2 wil2 will5in win4de win4g wir4 3wise with3 wiz5 w4k wl4es wl3in w4no 1wo2 wom1 wo5ven",
    "w5p wra4 wri4 writa4 w3sh ws4l ws4pe w5s4t 4wt wy4 x1a xac5e x4ago xam3 x4ap xas5 x3c2 x1e xe4cuto x2ed xer4i xe5ro x1h xhi2",
    "xhil5 xhu4 x3i xi5a xi5c xi5di x4ime xi5miz x3o x4ob x3p xpan4d xpecto5 xpe3d x1t2 x3ti x1u xu3a xx4 y5ac 3yar4 y5at y1b y1c",
    "y2ce yc5er y3ch ych4e ycom4 ycot4 y1d y5ee y1er y4erf yes4 ye4t y5gi 4y3h y1i y3la ylla5bl y3lo y5lu ymbol5 yme4 ympa3 yn3chr yn5d",
    "yn5g yn5ic 5ynx y1o4 yo5d y4o5g yom4 yo5net y4ons y4os y4ped yper5 yp3i y3po y4poc yp2ta y5pu yra5m yr5ia y3ro yr4r ys4c y3s2e ys3ica",
    "ys3io 3ysis y4so yss4 ys1t ys3ta ysur4 y3thin yt3ic y1w za1 z5a2b zar2 4zb 2ze ze4n ze4p z1er ze3ro zet4 2z1i z4il z4is 5zl",
    "4zm 1zo zo4m zo5ol zte4 4z1z2 z4zy .con5gr .de5riva .dri5v4 .eth1y6l1 .eu4ler .ev2 .ever5si5b .ga4s1om1 .ge4ome .ge5ot1 .he3mo1 .he3p6a .he3roe .in5u2t .kil2n3i .ko6r1te1 .le6ices",
    ".me4ga1l .met4ala .mim5i2c1 .mi1s4ers .ne6o3f .noe1th .non1e2m .poly1s .post1am .pre1am .rav5en1o .semi5 .sem4ic .semid6 .semip4 .semir4 .sem6is4 .semiv4 .sph6in1 .spin1o .ta5pes1tr .te3legr .to6pog .to2q",
    ".un3at5t .un5err5 .vi2c3ar .we2b1l .re1e4c a5bolic a2cabl af6fish am1en3ta5b anal6ys ano5a2c ans5gr ans3v anti1d an3ti1n2 anti1re a4pe5able ar3che5t ar2range as5ymptot ath3er1o1s at6tes. augh4tl au5li5f",
    "av3iou back2er. ba6r1onie ba1thy bbi4t be2vie bi5d2if bil2lab bio5m bi1orb bio1rh b1i3tive blan2d1 blin2d1 blon2d2 bor1no5 bo2t1u1l brus4q bus6i2er bus6i2es buss4ing but2ed. but4ted cad5e1m",
    "cat1a1s2 4chs. chs3hu chie5vo cig3a3r cin2q cle4ar co6ph1o3n cous2ti cri3tie croc1o1d cro5e2co c2tro3me6c 1cu2r1ance 2d3alone data1b dd5a5b d2d5ib de4als. de5clar1 de2c5lina de3fin3iti de2mos des3ic",
    "de2tic dic1aid dif5fra 3di1methy di2ren di2rer 2d1lead 2d1li2e 3do5word dren1a5l drif2t1a d1ri3pleg5 drom3e5d d3tab du2al. du1op1o1l ea4n3ies e3chas edg1l ed1uling eli2t1is e1loa en1dix eo3grap",
    "1e6p3i3neph1 e2r3i4an. e3spac6i eth1y6l1ene 5eu2clid1 feb1rua fermi1o 3fich fit5ted. fla1g6el flow2er. 3fluor gen2cy. ge3o1d ght1we g1lead get2ic. 4g1lish 5glo5bin 1g2nac gnet1ism gno5mo g2n1or. g2noresp",
    "2g1o4n3i1za graph5er. griev1 g1utan hair1s ha2p3ar5r hatch1 hex2a3 hite3sid h3i5pel1a4 hnau3z ho6r1ic. h2t1eou hypo1tha id4ios ifac1et ign4it ignit1er i4jk im3ped3a infra1s2 i5nitely. irre6v3oc i1tesima",
    "ith5i2l itin5er5ar janu3a japan1e2s je1re1m 1ke6ling 1ki5netic 1kovian k3sha la4c3i5e lai6n3ess lar5ce1n l3chai l3chil6d1 lead6er. lea4s1a 1lec3ta6b le3g6en2dre 1le1noid lith1o5g ll1fl l2l3ish l5mo3nell lo1bot1o1",
    "lo2ges. load4ed. load6er. l3tea lth5i2ly lue1p 1lunk3er 1lum5bia. 3lyg1a1mi ly5styr ma1la1p m2an. man3u1sc mar1gin1 medi2c med3i3cin medio6c1 me3gran3 m2en. 3mi3da5b 3milita mil2l1ag mil5li5li mi6n3is.",
    "mi1n2ut1er mi1n2ut1est m3ma1b 5maph1ro1 5moc1ra1t mo5e2las mol1e5c mon4ey1l mono3ch mo4no1en moro6n5is mono1s6 moth4et2 m1ou3sin m5shack2 mu2dro mul2ti5u n3ar4chs. n3ch2es1t ne3back 2ne1ski n1dieck nd3thr nfi6n3ites",
    "4n5i4an. nge5nes ng1ho ng1spr nk3rup n5less 5noc3er1os nom1a6l nom5e1no n1o1mist non1eq non1i4so 5nop1oly. no1vemb ns5ceiv ns4moo ntre1p obli2g1 o3chas odel3li odit1ic oerst2 oke1st o3les3ter",
    "oli3gop1o1 o1lo3n4om o3mecha6 onom1ic o3norma o3no2t1o3n o3nou op1ism. or4tho3ni4t orth1ri or5tively o4s3pher o5test1er o5tes3tor oth3e1o1s ou3ba3do o6v3i4an. oxi6d1ic pal6mat parag6ra4 par4a1le param4 para3me pee2v1",
    "phi2l3ant phi5lat1e3l pi2c1a3d pli2c1ab pli5nar poin3ca 1pole. poly1e po3lyph1ono 1prema3c pre1neu pres2pli pro2cess proc3i3ty. pro2g1e 3pseu2d pseu3d6o3d2 pseu3d6o3f2 pto3mat4 p5trol3 pu5bes5c quain2t1e qu6a3si3 quasir6",
    "quasis6 quin5tes5s qui3v4ar r1abolic 3rab1o1loi ra3chu r3a3dig radi1o6g r2amen 3ra4m5e1triz ra3mou ra5n2has ra1or r3bin1ge re2c3i1pr rec5t6ang re4t1ribu r3ial. riv1o1l 6rk. rk1ho r1krau 6rks. r5le5qu",
    "ro1bot1 ro5e2las ro5epide1 ro3mesh ro1tron r3pau5li rse1rad1i r1thou r1treu r1veil rz1sc sales3c sales5w 5sa3par5il sca6p1er sca2t1ol s4chitz schro1ding1 1sci2utt scrap4er. scy4th1 sem1a1ph se3mes1t se1mi6t5ic",
    "sep3temb shoe1st sid2ed. side5st side5sw si5resid sky1sc 3slova1kia 3s2og1a1my so2lute 3s2pace 1s2pacin spe3cio spher1o spi2c1il spokes5w sports3c sports3w s3qui3to s2s1a3chu1 ss3hat s2s3i4an. s5sign5a3b 1s2tamp",
    "s2t1ant5shi star3tli sta1ti st5b 1stor1ab strat1a1g strib5ut st5scr stu1pi4d1 styl1is su2per1e6 1sync 1syth3i2 swimm6 5tab1o1lism ta3gon. talk1a5 t1a1min t6ap6ath 5tar2rh tch1c tch3i1er t1cr teach4er.",
    "tele2g tele1r6o 3ter1gei ter2ic. t3ess2es tha4l1am tho3don th1o5gen1i tho1k2er thy4l1an thy3sc 2t3i4an. ti2n3o1m t1li2er tolo2gy tot3ic trai3tor1 tra1vers travers3a3b treach1e tr4ial. 3tro1le1um trof4ic. tro3fit",
    "tro1p2is 3trop1o5les 3trop1o5lis t1ro1pol3it tsch3ie ttrib1ut1 turn3ar t1wh ty2p5al ua3drati uad1ratu u5do3ny uea1m u2r1al. uri4al. us2er. v1ativ v1oir5du1 va6guer vaude3v 1verely. v1er1eig ves1tite vi1vip3a3r",
    "voice1p waste3w6a2 wave1g4 w3c week1n wide5sp wo4k1en wrap3aro writ6er. x1q xquis3 y5che3d ym5e5try y1stro yes5ter1y z3ian. z3o1phr z2z3w",
  ].join(" ");
  const exceptions = new Map(["as-so-ciate", "as-so-ciates", "dec-li-na-tion", "oblig-a-tory", "phil-an-thropic", "present", "presents", "project", "projects", "reci-procity", "re-cog-ni-zance", "ref-or-ma-tion", "ret-ri-bu-tion", "ta-ble"].map(word => [
    word.replace(/-/g, ""), word.split("-").slice(0, -1).map((_, i, chunks) =>
      chunks.slice(0, i + 1).join("").length)
  ]));
  let trie;
  return (token) => {
    // Do not add visual punctuation inside filenames, paths, numbers or acronyms.
    const core = /^([A-Za-z]{7,})[.,;:!?)\]]*$/.exec(token)?.[1];
    if (!core || core === core.toUpperCase()) return [];
    const word = core.toLowerCase();
    if (exceptions.has(word)) return exceptions.get(word);
    if (!trie) {
      trie = Object.create(null);
      for (const pattern of englishPatterns.split(" ")) {
        let node = trie, offset = 0;
        const weights = [];
        for (const ch of pattern) {
          if (ch >= "0" && ch <= "9") weights[offset] = Number(ch);
          else {
            node = node[ch] ??= Object.create(null);
            offset++;
          }
        }
        node.weights = weights;
      }
    }
    const padded = "." + word + ".";
    const scores = new Uint8Array(padded.length + 1);
    for (let start = 0; start < padded.length; start++) {
      let node = trie;
      for (let i = start; i < padded.length; i++) {
        node = node[padded[i]];
        if (!node) break;
        node.weights?.forEach((weight, j) => { scores[start + j] = Math.max(weight, scores[start + j]); });
      }
    }
    const breaks = [];
    // Use three letters on both sides for better legibility in small panes.
    for (let i = 3; i <= word.length - 3; i++) if (scores[i + 1] % 2) breaks.push(i);
    return breaks;
  };
})();

(() => {
  const byId = (id) => document.getElementById(id);
  const panel = byId("command-activity"), workspace = byId("pipeline-workspace");
  const head = byId("command-head"), body = byId("command-body");
  const bar = byId("command-bar"), number = byId("command-number");
  const navigation = byId("command-navigation");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const fields = ["goal", "effects"].map((id) => {
    const prefix = "command-" + id;
    const canvas = byId(prefix + "-canvas");
    const marquee = byId(prefix + "-marquee");
    return {
      id, label: id === "goal" ? "goal text" : "effects text",
      section: byId(prefix + "-section"),
      mirror: byId(prefix), canvas, context: canvas.getContext("2d"),
      marquee, track: marquee.firstElementChild, text: "", compact: id === "effects"
    };
  });
  const [goal, effects] = fields;
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;
  const chars = text => segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text);
  const empty = "Awaiting a goal.";
  let compact = false, frame = 0, visible = Infinity, hasGoal = false, currentNumber, lastNumber, edgePulse;

  function wrap(context, words, width, size, family) {
    context.font = size + "px " + family;
    const widths = new Map();
    const widthOf = text => {
      if (!widths.has(text)) widths.set(text, context.measureText(text).width);
      return widths.get(text);
    };
    const lines = [[]];
    let line = lines[0], used = 0;
    const newline = () => { line = []; lines.push(line); used = 0; };
    const space = () => { line.push(" "); used += widthOf(" "); };
    for (const token of words) {
      let word = token.letters;
      const whole = word.reduce((sum, c) => sum + widthOf(c), 0);
      if (line.length && used + widthOf(" ") + whole > width) {
        // Choose the latest valid break that fits, but don't turn a nearly
        // empty line into a single hyphenated chunk.
        const remaining = width - used - widthOf(" ");
        const split = used > width * .48 && token.breaks().findLast((i) =>
          i >= 3 && word.length - i >= 3 && widthOf(word.slice(0, i).join("") + "-") <= remaining);
        if (split) {
          space();
          line.push(...word.slice(0, split), "-");
          word = word.slice(split);
        }
        newline();
      }
      if (line.length) space();
      for (const char of word) {
        const next = widthOf(char);
        if (line.length && used + next > width) newline();
        line.push(char);
        used += next;
      }
    }
    return lines;
  }

  function wordsFor(text) {
    return text.split(/\s+/).filter(Boolean).map((token) => {
      let points;
      return { letters: chars(token), breaks: () => points ??= commandHyphenation(token) };
    });
  }

  function updateMarquee(field) {
    const { marquee, track, text } = field;
    if (marquee.hidden || field.section.hidden || compact) {
      field.scroll?.cancel();
      field.scroll = field.scrollKey = undefined;
      return;
    }
    const width = marquee.clientWidth;
    const scrollKey = JSON.stringify([width, text, reduce.matches]);
    if (field.scrollKey === scrollKey) return;
    field.scrollKey = scrollKey;
    field.scroll?.cancel();
    field.scroll = undefined;
    track.textContent = text;
    const textWidth = track.getBoundingClientRect().width;
    if (!width || textWidth <= width || reduce.matches || !track.animate) return;
    const gap = "       ";
    track.textContent = text + gap;
    const distance = track.getBoundingClientRect().width;
    track.textContent += text;
    field.scroll = track.animate([
      { transform: "translateX(0)" },
      { transform: "translateX(" + -distance + "px)" }
    ], { duration: Math.max(2600, distance * 36), delay: 700, iterations: Infinity });
    if (marquee.matches(":hover")) field.scroll.pause();
  }

  function fit() {
    if (compact || !workspace.clientHeight) return;
    const expanded = fields.filter((field) => !field.section.hidden && !field.compact && field.context && field.canvas.clientWidth > 0);
    for (const field of fields) field.layout = undefined;
    const vertical = (element, names) => {
      const styles = getComputedStyle(element);
      return names.reduce((sum, name) => sum + (parseFloat(styles[name]) || 0), 0);
    };
    // Measure the bar and padding separately. The canvases get only
    // the height the wrapped text uses, bounded by the available graph height.
    const active = fields.filter((field) => !field.section.hidden);
    const chrome = head.offsetHeight + vertical(panel, ["paddingTop","paddingBottom","borderTopWidth","borderBottomWidth"]) +
      vertical(body, ["paddingTop", "paddingBottom"]) + Math.max(0, active.length - 1) * vertical(body, ["rowGap"]) +
      active.reduce((height, field) =>
        height + field.section.offsetHeight - (expanded.includes(field) ? field.canvas.offsetHeight : 0), 0);
    const available = Math.max(12, workspace.clientHeight - 26 - chrome - 3);
    const ratio = Math.max(1, Math.min(3, globalThis.devicePixelRatio || 1));
    const input = expanded.map((field) => {
      const style = getComputedStyle(field.canvas);
      return {
        field, width: field.canvas.clientWidth, family: style.fontFamily || "monospace",
        words: wordsFor(field.text),
        preferred: field.text === empty ? 13 : parseFloat(style.fontSize) || 14
      };
    });
    const layoutsAt = (scale) => input.map(({ field, width, family, words, preferred }) => {
      const size = preferred * scale, line = size * 1.35;
      const lines = wrap(field.context, words, width - 1, size, family);
      const height = Math.ceil(line * lines.length + 1);
      return { field, width, family, lines, size, line, height, ratio };
    });
    let layouts = layoutsAt(1);
    if (layouts.reduce((n, item) => n + item.height, 0) > available) {
      let lo = .04, hi = 1;
      for (let i = 0; i < 11; i++) {
        const mid = (lo + hi) / 2;
        if (layoutsAt(mid).reduce((n, item) => n + item.height, 0) <= available) lo = mid;
        else hi = mid;
      }
      layouts = layoutsAt(lo);
    }
    for (const layout of layouts) {
      const { canvas } = layout.field;
      layout.field.layout = layout;
      canvas.style.height = layout.height + "px";
      const w = Math.ceil(layout.width * ratio), h = Math.ceil(layout.height * ratio);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    }
  }

  function paint() {
    let budget = visible;
    for (const field of fields) {
      if (field.compact || !field.layout) continue;
      const { context } = field;
      const { width, height, family, lines, size, line, ratio } = field.layout;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.textBaseline = "alphabetic";
      context.font = size + "px " + family;
      if ("fontKerning" in context) context.fontKerning = "none";
      context.fillStyle = field.id === "effects" ? "#e0f8e4" : field.text === empty ? "#badfc3" : "#f0fff2";
      for (let row = 0; row < lines.length && budget > 0; row++) {
        const letters = lines[row].slice(0, budget);
        context.fillText(letters.join(""), 0, row * line + size);
        budget -= letters.length;
      }
    }
  }

  function relayout() {
    for (const field of fields) updateMarquee(field);
    if (compact) return;
    fit();
    paint();
  }

  function showField(field) {
    const isHidden = !field.text;
    const interactive = hasGoal && !isHidden;
    const folded = interactive && field.compact;
    const { section } = field;
    section.hidden = isHidden;
    field.canvas.hidden = folded || isHidden;
    field.marquee.hidden = !folded;
    section.classList.toggle("is-clickable", interactive);
    if (interactive) {
      const action = (folded ? "Expand " : "Collapse ") + field.label;
      section.tabIndex = 0;
      section.title = action;
      section.setAttribute("role", "button");
      section.setAttribute("aria-label", action);
      section.setAttribute("aria-expanded", String(!folded));
    } else {
      for (const attribute of ["tabindex", "title", "role", "aria-label", "aria-expanded"]) {
        section.removeAttribute(attribute);
      }
    }
  }

  function activateOnClickOrKey(element, activate) {
    element.addEventListener("click", activate);
    element.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) activate();
    });
  }

  for (const field of fields) {
    activateOnClickOrKey(field.section, () => {
      if (!hasGoal || !field.text) return;
      cancelAnimationFrame(frame);
      visible = Infinity;
      field.compact = !field.compact;
      showField(field);
      relayout();
    });
    field.marquee.addEventListener("pointerenter", () => field.scroll?.pause());
    field.marquee.addEventListener("pointerleave", () => field.scroll?.play());
  }

  function updateBar() {
    number.textContent = currentNumber == null ? "Goal —" :
      "Goal #" + currentNumber + (compact ? "" : "/" + lastNumber);
    const action = compact ? "Expand goal panel" : "Collapse goal panel";
    bar.title = action;
    bar.setAttribute("aria-label", action + (currentNumber == null ? ": no goal yet" : ": goal " + currentNumber));
    bar.setAttribute("aria-expanded", String(!compact));
    navigation.hidden = compact || currentNumber == null;
  }

  function togglePanel() {
    cancelAnimationFrame(frame);
    visible = Infinity;
    compact = !compact;
    panel.classList.toggle("is-compact", compact);
    body.hidden = compact;
    updateBar();
    relayout();
  }

  activateOnClickOrKey(bar, togglePanel);
  head.addEventListener("click", (event) => {
    if (!bar.contains(event.target) && !navigation.contains(event.target)) togglePanel();
  });

  globalThis.updateCommandScreenNumber = (nextNumber, newestNumber) => {
    currentNumber = nextNumber;
    lastNumber = newestNumber;
    updateBar();
  };

  globalThis.pulseCommandScreen = () => {
    if (!panel.animate) return;
    edgePulse?.cancel();
    const green = "#8fffad";
    const frames = reduce.matches ? [{ borderColor: green }, { borderColor: green }] :
      [{ borderColor: green }, { borderColor: green, offset: .24 }, { borderColor: getComputedStyle(panel).borderColor }];
    edgePulse = panel.animate(frames, { duration: reduce.matches ? 850 : 1450, easing: "ease-out" });
  };

  globalThis.renderCommandScreen = (nextGoal, nextEffects, { animate = false, ready = Boolean(nextGoal || nextEffects) } = {}) => {
    cancelAnimationFrame(frame);
    hasGoal = ready;
    if (!hasGoal) for (const field of fields) field.compact = field.id === "effects";
    goal.text = nextGoal || (ready ? "" : empty);
    effects.text = nextEffects || "";
    goal.mirror.textContent = goal.text;
    effects.mirror.textContent = effects.text;
    byId("command-effects-label").hidden = effects.mirror.hidden = !effects.text;
    for (const field of fields) showField(field);
    visible = animate && !reduce.matches && !compact ? 0 : Infinity;
    relayout();
    const count = fields.reduce((total, field) =>
      total + (field.layout?.lines.reduce((n, line) => n + line.length, 0) ?? 0), 0);
    if (visible !== 0 || !count) { visible = Infinity; paint(); return; }
    const duration = Math.max(160, Math.min(1000, count * 4.6));
    let start;
    function tick(time) {
      start ??= time;
      const progress = Math.min(1, (time - start) / duration);
      visible = progress === 1 ? Infinity : Math.ceil(progress * count);
      paint();
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  };
  reduce.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    visible = Infinity;
    relayout();
  });
  const sizeObserver = new ResizeObserver(relayout);
  sizeObserver.observe(workspace);
  sizeObserver.observe(panel.parentElement);
  updateBar();
  globalThis.renderCommandScreen("", "");
})();

(() => {
  const payload = JSON.parse(document.getElementById("pipeline-data").textContent);
  let fullGraph = payload.graph;
  let graph = payload.viewGraph || fullGraph;
  let dot = payload.dot;
  let widthInfo = payload.widthInfo || null;
  let viewRevision = payload.viewRevision ?? 0;
  let renderOptions = { direction: "LR", startGroup: null, endGroup: null, groupColumns: {}, graphWidth: null, ...payload.renderOptions };
  let fullGroups = new Map(fullGraph.groups.map((group) => [group.key, group]));
  const vscode = typeof acquireVsCodeApi === "function" ? acquireVsCodeApi() : null;
  const elements = {};
  for (const element of document.querySelectorAll("[id]")) {
    elements[element.id] = element;
  }
  let nodes = new Map();
  let groups = new Map();
  let upstreamTargets = [];
  const nodeElements = new Map();
  const previousNodeStates = new Map();
  const flashes = new WeakMap();
  const emphasized = new Map();
  let emphasizedRun;
  let targetReadNames = new Set();
  const targetReadEyes = new Map();
  let targetReadLayer;
  let targetProgress = new Map();
  let progressRevision = -1;
  let commandActivityRevision = -1;
  let commandEntries = [];
  let selectedCommandNumber = null;
  const bubbleMotions = new WeakMap();
  const progressBubbles = new Map();
  let progressLayer;
  let nextProgressClipId = 0;
  const edgeElements = new Map();
  const groupElements = new Map();
  const overviewElements = new Map();
  let overview = null;
  const viewport = elements["graph-viewport"];
  let svg = viewport.querySelector("svg");
  const state = {
    selected: new Set(), inspected: null, inspectedGroup: null,
    search: "", group: "", pan: null, suppressGraphClick: false, busy: false, contextMenu: null
  };
  let spaceGesture;
  let originalBox = [0, 0, 1, 1];
  let viewBox = originalBox.slice();
  let layoutWorker;
  let layoutRequest = 0;
  let pendingLayout;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const savedState = vscode?.getState();
  let flowDots = savedState?.flowDots !== false;
  let followActivity = savedState?.followActivity === true;
  let activeRunNodes = new Set();
  let activityCheckFrame = null;
  let activityTweenFrame = null;
  let cameraDestination = null;
  let pausedActivity = null;
  let liveRefresh = payload.liveRefresh;
  let pipelineRun = { state: vscode ? "unknown" : "snapshot", active: [], done: [] };
  const dataKinds = {
    list: ["≡", "List"],
    numeric: ["1.2", "Numeric vector"],
    character: ["Aa", "Character vector"],
    logical: ["T/F", "Logical vector"],
    integer: ["#", "Integer vector"],
    "data.frame": ["▦", "Data frame"],
    tibble: ["▤", "Tibble"],
    class: ["◇", "Classed object"]
  };

  function updatePipelineRun() {
    const labels = { idle: "Idle", running: "Pipeline running…", unknown: "Run unverified", snapshot: "Snapshot" };
    const notch = elements["pipeline-run"];
    const status = labels[pipelineRun.state] || labels.unknown;
    const label = elements["pipeline-run-label"];
    if (label.textContent !== status) label.textContent = status;
    elements["pipeline-workspace"].dataset.run = pipelineRun.state;
    notch.title = pipelineRun.state === "running"
      ? (pipelineRun.source === "extension" ? "The calling extension reports a pipeline invocation in progress." : "Targets has dispatched work.")
      : pipelineRun.state === "idle" ? "No active targets detected" : "Live pipeline activity is unavailable";
    if (pipelineRun.runId && pipelineRun.runId !== emphasizedRun) {
      emphasizedRun = pipelineRun.runId;
      emphasized.clear();
    }
    const { active, waiting, states } = globalThis.TarboristGraphModel.graphRunStyles(graph, pipelineRun);
    activeRunNodes = active;
    const { completed, cached, failed, settled, outstanding, hasRunData } =
      globalThis.TarboristGraphModel.graphRunCounts(graph, pipelineRun);
    const meter = elements["pipeline-run-meter"];
    const counts = elements["pipeline-run-counts"];
    const total = graph.nodes.length;
    const visible = pipelineRun.state === "running" && total > 0;
    meter.hidden = counts.hidden = !visible;
    meter.max = Math.max(1, total);
    if (hasRunData) meter.value = settled;
    else meter.removeAttribute("value");
    const shownOnly = graph.partial || total !== fullGraph.nodes.length;
    counts.textContent = visible ? completed + " completed · " + cached + " up to date · " + outstanding + " outstanding" + (failed ? " (" + failed + " failed)" : "") + (shownOnly ? " · shown targets" : "") : "";
    for (const item of elements["graph-legend"].querySelectorAll(".run-legend")) item.hidden = !visible;
    meter.title = shownOnly
      ? "Counts shown targets only; some targets may be omitted."
      : "Counts use confirmed completions and skips from this run.";
    meter.setAttribute("aria-label", meter.title);
    for (const [id, element] of nodeElements) {
      const node = nodes.get(id);
      const status = globalThis.TarboristGraphModel.graphNodeLiveStatus(node, pipelineRun.state, states.get(id));
      element.dataset.liveStatus = status;
      updateTargetTooltip(node, element, pipelineRun.state === "running" ? states.get(id) : undefined);
      const previous = previousNodeStates.get(node.name);
      previousNodeStates.set(node.name, status);
      if (previous === status) continue;
      flashes.get(element)?.cancel();
      if (previous === undefined || reducedMotion.matches || document.hidden) continue;
      const paint = status === "error" ? ["#ef5c58", "#9f272e", "#fadad5", "#b9474c"]
        : status === "running" || (status === "completed" && previous !== "running")
          ? ["#38d976", "#087348", "#dcf0e2", status === "running" ? "#00825d" : "#278451"] : null;
      const shape = element.querySelector(".target-shape");
      if (!paint || !shape) continue;
      const kind = status === "error" ? "error" : "green";
      const kinds = emphasized.get(node.name) ?? new Set();
      if (kinds.has(kind)) continue;
      kinds.add(kind);
      emphasized.set(node.name, kinds);
      flashes.set(element, shape.animate([
        { fill: paint[0], stroke: paint[1], strokeWidth: 3.5 },
        { fill: paint[2], stroke: paint[3], strokeWidth: status === "running" ? 2 : 1 }
      ], { duration: 900, easing: "cubic-bezier(.15,.45,.45,1)" }));
    }
    const known = new Set(fullGraph.nodes.map((node) => node.name));
    for (const name of previousNodeStates.keys())
      if (!known.has(name)) previousNodeStates.delete(name);
    for (const [key, element] of edgeElements) {
      element.classList.toggle("is-waiting", waiting.has(key));
    }
    drawTargetProgress();
    updateOverviewProgress();
    scheduleActivityFocus();
  }

  function updateTargetTooltip(node, element, observed) {
    const status = observed && observed !== "waiting" ? observed
      : globalThis.TarboristGraphModel.targetStatusAppearance(
        globalThis.TarboristGraphModel.graphNodeStatus(node), graph.graphSource).label;
    const error = globalThis.TarboristGraphModel.targetErrorDescription(node, observed);
    const details = [node.description, node.name, status,
      globalThis.TarboristGraphModel.cancellationDescription(node), error,
      node.file && `${relativeFile(node.file)}:${node.line || 1}`].filter(Boolean);
    const title = element.querySelector("title");
    if (title) title.textContent = details.join("\n");
    const description = [node.description, objectTypeLabel(node), node.classWarning,
      globalThis.TarboristGraphModel.cancellationDescription(node), error].filter(Boolean).join(" ");
    if (description) element.setAttribute("aria-description", description);
    else element.removeAttribute("aria-description");
    if (node.id === state.inspected) {
      elements["target-error"].textContent = error;
      elements["target-error"].hidden = !error;
    }
  }

  function updateOverviewProgress() {
    if (!overview) return;
    const lookup = globalThis.TarboristGraphModel.subpipelineRunLookup(pipelineRun);
    for (const box of overview.boxes) {
      const element = overviewElements.get(box.id);
      if (!element) continue;
      const progress = globalThis.TarboristGraphModel.subpipelineProgress(box, pipelineRun, graph.graphSource, lookup);
      const colors = globalThis.TarboristGraphModel.subpipelineColors(box, progress);
      const label = element.querySelector(".overview-remaining");
      if (label) label.textContent = progress.label;
      drawOverviewDonut(element, progress);
      const shape = element.querySelector(".target-shape");
      shape?.setAttribute("fill", colors.fill);
      shape?.setAttribute("stroke", colors.stroke);
      const title = element.querySelector("title");
      if (title) title.textContent = progress.tooltip;
      element.setAttribute("aria-label", progress.tooltip);
      if (box.key && box.key === state.inspectedGroup) {
        elements["selected-group-count"].textContent = `${progress.total} displayed targets, including nested subpipelines. ${progress.remaining} remaining.`;
      }
    }
  }

  // A persistent SVG badge above each condensed box. Its segments use only
  // confirmed completed/cached counts and exclude canceled targets from work.
  function drawOverviewDonut(element, progress) {
    let donut = element.querySelector(".overview-donut");
    if (!donut) {
      const shape = element.querySelector(".target-shape");
      if (!shape) return;
      const box = shape.getBBox();
      const cx = box.x + box.width / 2, cy = box.y - 20;
      donut = progressSvg("g", {class: "overview-donut", transform: "translate(" + cx + " " + cy + ")", role: "img"});
      const ring = {cx: 0, cy: 0, r: 13, "stroke-width": 4, fill: "none", pathLength: 100, transform: "rotate(-90)"};
      donut.append(
        progressSvg("circle", {cx: 0, cy: 0, r: 17, fill: "#26343d"}),
        progressSvg("circle", {...ring, class: "overview-donut-track", stroke: "#ffffff"}),
        progressSvg("circle", {...ring, class: "overview-donut-completed", stroke: "#55df8e"}),
        progressSvg("circle", {...ring, class: "overview-donut-cached", stroke: "#81c9f8"}),
        progressSvg("text", {class: "overview-donut-label", x: 0, y: 0, fill: "#ffffff",
          "text-anchor": "middle", "dominant-baseline": "central",
          "font-family": "Arial, sans-serif", "font-size": 8, "font-weight": 600})
      );
      element.append(donut);
    }
    const completed = progress.eligible ? 100 * progress.completed / progress.eligible : 0;
    const cached = progress.eligible ? 100 * progress.cached / progress.eligible : 0;
    const track = donut.querySelector(".overview-donut-track");
    track.setAttribute("stroke", progress.eligible ? "#ffffff" : "#9aa0a8");
    const completedArc = donut.querySelector(".overview-donut-completed");
    completedArc.setAttribute("stroke-dasharray", completed + " " + (100 - completed));
    completedArc.setAttribute("visibility", completed > 0 ? "visible" : "hidden");
    const cachedArc = donut.querySelector(".overview-donut-cached");
    cachedArc.setAttribute("stroke-dasharray", cached + " " + (100 - cached));
    cachedArc.setAttribute("stroke-dashoffset", -completed);
    cachedArc.setAttribute("visibility", cached > 0 ? "visible" : "hidden");
    const text = progress.fraction === null ? "–" : Math.round(progress.fraction * 100) + "%";
    donut.querySelector(".overview-donut-label").textContent = text;
    donut.setAttribute("aria-label", progress.fraction === null ? "No eligible targets" : text + " ready: " +
      progress.completed + " completed, " + progress.cached + " up to date, " + progress.remaining + " remaining");
    donut.dataset.progress = progress.fraction === null ? "none" : String(progress.fraction);
  }

  function mountOverview() {
    overview = globalThis.TarboristGraphModel.buildSubpipelineOverview(graph);
    const byId = new Map(overview.boxes.map((box) => [box.id, box]));
    for (const element of svg.querySelectorAll(".node")) {
      const box = byId.get(element.id);
      if (!box) continue;
      overviewElements.set(box.id, element);
      element.classList.add("overview-node");
      element.querySelector("path, polygon, ellipse, rect")?.classList.add("target-shape");
      const labels = element.querySelectorAll("text");
      if (labels.length > 1) labels[labels.length - 1].classList.add("overview-remaining");
      // Paint condensed nodes and badges above Graphviz dependency paths.
      element.parentNode.appendChild(element);
      const wrapper = element.querySelector(":scope > g > a");
      wrapper?.removeAttributeNS("http://www.w3.org/1999/xlink", "title");
      wrapper?.removeAttribute("title");
      element.setAttribute("tabindex", "0");
      element.setAttribute("role", "button");
      const inspect = () => {
        if (box.key) selectGroup(box.key);
        else {
          state.group = "__ungrouped__";
          elements["group-filter"].value = state.group;
          selectTarget(null);
        }
      };
      element.addEventListener("click", (event) => { if (event.button === 0) inspect(); });
      element.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); inspect(); } });
      element.addEventListener("dblclick", () => { void setLayout({ subpipelinesOnly: false }); });
    }
    updateOverviewProgress();
  }

  function objectTypeLabel(node) {
    const kind = dataKinds[node.objectType]?.[1];
    if (!kind) return "";
    if (node.outputClass) return `Output class: ${node.outputClass} (${node.objectTypeSource})`;
    return node.objectTypeSource === "recorded" ? `${kind} (recorded)` : `${kind} (inferred from code)`;
  }

  function addOutputBadges() {
    for (const [id, element] of nodeElements) {
      const node = nodes.get(id);
      const name = element.querySelector("text");
      if (!name || !Object.hasOwn(dataKinds, node.objectType)) continue;
      const [symbol] = dataKinds[node.objectType];
      const label = objectTypeLabel(node);
      const box = name.getBBox();
      const textRight = Math.max(...Array.from(element.querySelectorAll("text"))
        .map((label) => { const bounds = label.getBBox(); return bounds.x + bounds.width; }));
      const ns = svg.namespaceURI;
      const badge = document.createElementNS(ns, "g");
      badge.setAttribute("class", "output-badge");
      badge.setAttribute("transform", "translate(" + (textRight + 16) + " " + (box.y + box.height / 2) + ")");
      const title = document.createElementNS(ns, "title");
      title.textContent = label;
      const pill = document.createElementNS(ns, "rect");
      const width = symbol.length > 1 ? 19 : 12;
      for (const [key, value] of Object.entries({ x: -width / 2, y: -6, width, height: 12, rx: 4, fill: "#fbfcfd", stroke: "#637783", "stroke-width": .75 })) {
        pill.setAttribute(key, value);
      }
      const text = document.createElementNS(ns, "text");
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("dominant-baseline", "central");
      text.setAttribute("fill", "#234352");
      text.setAttribute("font-family", "monospace");
      text.setAttribute("font-size", "8");
      text.setAttribute("font-weight", "600");
      text.textContent = symbol;
      badge.append(title, pill, text);
      element.appendChild(badge);
    }
  }

  function addDispatchPattern() {
    const ns = svg.namespaceURI;
    const create = (tag, attrs) => {
      const element = document.createElementNS(ns, tag);
      for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
      return element;
    };
    const defs = create("defs", {});
    const pattern = create("pattern", {
      id: "tarborist-dispatched-stripes", width: 10, height: 10,
      patternUnits: "userSpaceOnUse", patternTransform: "rotate(35)"
    });
    pattern.append(
      create("rect", { width: 10, height: 10, fill: "#fff3bf" }),
      create("rect", { width: 3, height: 10, fill: "#f3df92" }),
      create("animateTransform", {
        attributeName: "patternTransform", type: "translate", from: "0 0",
        to: "10 0", additive: "sum", dur: "2.4s", repeatCount: "indefinite"
      })
    );
    defs.append(pattern);
    svg.prepend(defs);
  }

  function updateTargetReadEyes() {
    if (!svg) return;
    for (const [id, element] of nodeElements) {
      const existing = targetReadEyes.get(id);
      if (!targetReadNames.has(nodes.get(id)?.name)) {
        existing?.remove();
        targetReadEyes.delete(id);
        continue;
      }
      if (existing) continue;
      const shape = element.querySelector(".target-shape");
      const shapeMatrix = shape?.getCTM();
      const svgMatrix = svg.getCTM();
      if (!shapeMatrix || !svgMatrix) continue;
      const box = shape.getBBox();
      const matrix = svgMatrix.inverse().multiply(shapeMatrix).translate(box.x + 5, box.y - 3);
      const values = [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f];
      if (!values.every(Number.isFinite)) continue;
      const ns = svg.namespaceURI;
      if (!targetReadLayer) {
        targetReadLayer = document.createElementNS(ns, "g");
        targetReadLayer.setAttribute("class", "target-read-layer");
        targetReadLayer.setAttribute("aria-hidden", "true");
        // Paint above all Graphviz edges, flow dots, and target progress notes.
        svg.append(targetReadLayer);
      }
      const eye = document.createElementNS(ns, "g");
      eye.setAttribute("class", "target-read-eye");
      eye.classList.toggle("is-muted", element.classList.contains("is-muted"));
      eye.setAttribute("transform", "matrix(" + values.join(" ") + ")");
      eye.setAttribute("aria-hidden", "true");
      const slot = document.createElementNS(ns, "rect");
      for (const [name, value] of Object.entries({ width: 19, height: 7, rx: 3.5 })) slot.setAttribute(name, value);
      const light = document.createElementNS(ns, "circle");
      for (const [name, value] of Object.entries({ cx: 3.5, cy: 3.5, r: 2 })) light.setAttribute(name, value);
      eye.append(slot, light);
      targetReadLayer.append(eye);
      targetReadEyes.set(id, eye);
    }
    if (!targetReadEyes.size) {
      targetReadLayer?.remove();
      targetReadLayer = undefined;
    }
  }

  function progressSvg(tag, attributes = {}) {
    const child = document.createElementNS(svg.namespaceURI, tag);
    for (const [name, value] of Object.entries(attributes)) child.setAttribute(name, value);
    return child;
  }

  function appendProgressDonut(parent, fraction, cx, cy, radius) {
    const circle = { cx, cy, r: radius };
    parent.append(progressSvg("circle", { ...circle, class: "target-progress-track" }));
    if (fraction > 0) parent.append(progressSvg("circle", {
      ...circle, class: "target-progress-arc", pathLength: 100,
      "stroke-dasharray": [fraction * 100, 100].join(" "),
      transform: "rotate(-90 " + cx + " " + cy + ")"
    }));
  }

  function drawInlineTargetProgress(element, fraction) {
    const previous = element.querySelector(".target-inline-progress");
    if (fraction === undefined) { previous?.remove(); return false; }
    if (previous?.dataset.progress === String(fraction)) return true;
    let badge = previous;
    if (!badge) {
      const shape = element.querySelector(".target-shape");
      const label = element.querySelector("text");
      if (!shape || !label) return false;
      const box = shape.getBBox(), text = label.getBBox();
      const cx = Math.max(box.x + 5.5, text.x - 7);
      const cy = box.y + box.height / 2;
      if (box.height < 12 || cx + 5 > text.x) return false;
      badge = progressSvg("g", { class: "target-inline-progress", role: "img",
        transform: "translate(" + cx + " " + cy + ")" });
      element.append(badge);
    }
    const description = Math.round(fraction * 100) + "% complete";
    badge.dataset.progress = String(fraction);
    badge.setAttribute("aria-label", description);
    const title = progressSvg("title");
    title.textContent = description;
    badge.replaceChildren(title, progressSvg("circle", { class: "target-progress-disc", r: 5, cx: 0, cy: 0 }));
    appendProgressDonut(badge, fraction, 0, 0, 3.5);
    return true;
  }

  function drawTargetProgress(alreadyVisible = new Set()) {
    if (!svg) return;
    const finished = new Set([...(pipelineRun.done || []), ...(pipelineRun.errored || [])]);
    for (const [id, nodeElement] of nodeElements) {
      const name = nodes.get(id)?.name;
      const target = finished.has(name) ? undefined : targetProgress.get(name);
      const existing = progressBubbles.get(id);
      const values = Array.isArray(target?.progress) ? target.progress :
        Number.isFinite(target?.progress) ? [target.progress] : [];
      const inline = drawInlineTargetProgress(nodeElement, values.length === 1 ? values[0] : undefined);
      const bubbleValues = inline ? [] : values;
      const percentages = bubbleValues.map((value) => Math.round(value * 100) + "%").join(" / ");
      const message = target?.message?.trim() || percentages;
      if (!message) {
        if (!existing) continue;
        progressBubbles.delete(id);
        if (reducedMotion.matches || document.hidden) { existing.remove(); continue; }
        existing.classList.add("is-exiting");
        existing.setAttribute("aria-hidden", "true");
        const sign = existing.querySelector(".target-progress-sign");
        const start = getComputedStyle(sign).transform;
        bubbleMotions.get(existing)?.cancel();
        const fall = sign.animate([
          { transform: start, opacity: 1 },
          { transform: "translateY(27px)", opacity: 0 }
        ], { duration: 260, easing: "cubic-bezier(.5,0,.8,.5)", fill: "forwards" });
        fall.onfinish = () => existing.remove();
        continue;
      }
      const signature = JSON.stringify([message, bubbleValues]);
      if (existing?.dataset.signature === signature) continue;
      const shape = nodeElement.querySelector(".target-shape");
      if (!shape) continue;
      const shapeMatrix = shape.getCTM();
      const svgMatrix = svg.getCTM();
      if (!shapeMatrix || !svgMatrix) continue;
      const anchor = svgMatrix.inverse().multiply(shapeMatrix);
      if (![anchor.a, anchor.b, anchor.c, anchor.d, anchor.e, anchor.f].every(Number.isFinite)) continue;
      const { x, y, width } = shape.getBBox();
      const create = progressSvg;
      const xText = 8 + 15 * bubbleValues.length;
      const bubble = existing || create("g", { class: "target-progress-bubble", role: "img" });
      const sign = existing?.querySelector(".target-progress-sign") || create("g", { class: "target-progress-sign" });
      bubble.setAttribute("aria-label", [target.message, percentages].filter(Boolean).join(", "));
      bubble.dataset.signature = signature;
      const title = create("title");
      title.textContent = bubble.getAttribute("aria-label");
      const body = create("rect", { width: 1, height: 19, rx: 6 });
      const group = groups.get(nodes.get(id)?.groupId);
      if (group) {
        const [, , fill] = globalThis.TarboristGraphModel.groupPaletteColors(group, graph.groups.indexOf(group));
        body.setAttribute("fill", fill);
      }
      const text = create("text", { x: xText, y: 13 });
      const letters = [...message];
      text.textContent = letters.length > 48 ? letters.slice(0, 47).join("") + "…" : message;
      sign.replaceChildren(body, text);
      bubbleValues.forEach((fraction, i) => appendProgressDonut(sign, fraction, 12 + 15 * i, 9.5, 5));
      let clipRect;
      if (existing) {
        bubble.querySelector("title").replaceWith(title);
        clipRect = bubble.querySelector("clipPath rect");
      } else {
        // A trailing root SVG layer paints above every dependency path and flow dot.
        if (!progressLayer) {
          progressLayer = create("g", { class: "target-progress-layer" });
          svg.insertBefore(progressLayer, targetReadLayer ?? null);
        }
        const clipId = "tarborist-progress-clip-" + ++nextProgressClipId;
        const clip = create("clipPath", { id: clipId });
        clipRect = create("rect", { x: -2, y: -2, height: 26 });
        clip.append(clipRect);
        // Clip at the target top while the sign rises and falls behind it.
        const clipped = create("g", { "clip-path": "url(#" + clipId + ")" });
        clipped.append(sign);
        bubble.append(title, clip, clipped);
        bubble.classList.toggle("is-muted", nodeElement.classList.contains("is-muted"));
        progressLayer.append(bubble);
        progressBubbles.set(id, bubble);
      }
      const bubbleWidth = xText + text.getComputedTextLength() + 8;
      body.setAttribute("width", bubbleWidth);
      clipRect.setAttribute("width", bubbleWidth + 4);
      const matrix = anchor.translate(x + (width - bubbleWidth) / 2, y - 24);
      bubble.setAttribute("transform", "matrix(" + [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].join(" ") + ")");
      if (!existing && !alreadyVisible.has(name) && !reducedMotion.matches && !document.hidden) {
        bubbleMotions.set(bubble, sign.animate([
          { transform: "translateY(24px)", opacity: 0 },
          { transform: "translateY(0)", opacity: 1 }
        ], { duration: 210, easing: "cubic-bezier(.17,.72,.28,1)" }));
      }
    }
  }

  function updateFlowMotion() {
    const enabled = flowDots && !reducedMotion.matches;
    elements["flow-animation"].disabled = reducedMotion.matches;
    elements["flow-animation"].setAttribute("aria-pressed", String(enabled));
    elements["flow-animation"].title = reducedMotion.matches
      ? "Flow dots are off because reduced motion is enabled" : "Show moving dots along dependency edges";
    viewport.classList.toggle("show-flow-dots", enabled);
    if (!reducedMotion.matches && !document.hidden) {
      svg?.unpauseAnimations();
    } else {
      svg?.pauseAnimations();
    }
  }

  function relativeFile(file) {
    const root = String(fullGraph.workspaceRoot || "").replace(/\\/g, "/").replace(/\/$/, "");
    const normalized = String(file || "").replace(/\\/g, "/");
    return root && normalized.startsWith(`${root}/`) ? normalized.slice(root.length + 1) : normalized;
  }

  function openTargetDefinition(node) {
    if (!node?.file) {
      return;
    }
    if (vscode) {
      vscode.postMessage({ type: "openTarget", name: node.name });
      return;
    }
    const query = new URLSearchParams({ target: node.name });
    if (fullGraph.rootFile) {
      query.set("pipeline", fullGraph.rootFile);
    }
    const link = document.createElement("a");
    // The editor decodes its URI query before handing it to the extension.
    link.href = `positron://tylermorganwall.tarborist/open-target?${encodeURIComponent(query.toString())}`;
    link.target = "_blank";
    link.rel = "noopener";
    link.click();
  }

  function closeContextMenu(restoreFocus = false) {
    const menu = state.contextMenu;
    if (!menu) {
      return;
    }
    elements["target-context-menu"].hidden = true;
    menu.owner.setAttribute("aria-expanded", "false");
    state.contextMenu = null;
    scheduleActivityFocus();
    if (restoreFocus) {
      (menu.owner.isConnected ? menu.owner : viewport).focus({ preventScroll: true });
    }
  }

  function openContextMenu(id, clientX, clientY) {
    const node = nodes.get(id);
    const owner = nodeElements.get(id);
    if (!node || !owner) {
      return;
    }
    closeContextMenu();
    cancelActivityTween();
    state.contextMenu = { name: node.name, owner };
    owner.setAttribute("aria-expanded", "true");
    const menu = elements["target-context-menu"];
    menu.setAttribute("aria-label", `Actions for target ${node.name}`);
    elements["context-target-name"].textContent = node.name;
    elements["context-open-source"].textContent = vscode ? "Open definition" : "Open definition in Positron";
    elements["context-open-source"].setAttribute("aria-disabled", String(!node.file));
    elements["context-source-note"].textContent = !node.file ? "No source definition was found for this target."
      : vscode ? `${relativeFile(node.file)}:${node.line || 1}:${node.character || 1}`
        : "";
    elements["context-source-note"].hidden = !elements["context-source-note"].textContent;
    menu.style.left = "0px";
    menu.style.top = "0px";
    menu.hidden = false;
    const box = menu.getBoundingClientRect();
    const targetBox = owner.getBoundingClientRect();
    const x = clientX ?? targetBox.left + targetBox.width / 2;
    const y = clientY ?? targetBox.bottom;
    menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - box.width - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - box.height - 8))}px`;
    elements["context-open-source"].focus({ preventScroll: true });
  }

  function groupPath(groupId) {
    const labels = [];
    const visited = new Set();
    while (groups.has(groupId) && !visited.has(groupId)) {
      visited.add(groupId);
      const group = groups.get(groupId);
      labels.unshift(group.label);
      groupId = group.parentId;
    }
    return labels.join(" / ") || "Ungrouped";
  }

  function selectedTargetNames() {
    return [...state.selected].map((id) => nodes.get(id)?.name).filter((name) => name !== undefined);
  }

  function matchesUpstreamFilter(names) {
    const focus = new Set(upstreamTargets);
    return names.length === focus.size && names.every((name) => focus.has(name));
  }

  function saveState() {
    vscode?.setState({
      selectedNames: selectedTargetNames(),
      inspectedName: nodes.get(state.inspected)?.name || null,
      inspectedGroup: state.inspectedGroup,
      search: state.search,
      group: state.group,
      groupPath: state.group ? groupPath(state.group) : null,
      upstreamTargets,
      flowDots,
      followActivity,
      liveRefresh
    });
  }

  function nodeMatchesFilter(node) {
    if (state.search && !node.name.toLowerCase().includes(state.search)) {
      return false;
    }
    if (!state.group) {
      return true;
    }
    if (state.group === "__ungrouped__") {
      return !node.groupId;
    }
    const visited = new Set();
    let groupId = node.groupId;
    while (groupId && !visited.has(groupId)) {
      if (groupId === state.group) {
        return true;
      }
      visited.add(groupId);
      groupId = groups.get(groupId)?.parentId;
    }
    return false;
  }

  function updateHighlight() {
    const matching = new Set(graph.nodes.filter(nodeMatchesFilter).map((node) => node.id));
    const neighborhood = new Set(state.selected);
    for (const edge of graph.edges) {
      if (state.selected.has(edge.from) || state.selected.has(edge.to)) {
        neighborhood.add(edge.from);
        neighborhood.add(edge.to);
      }
    }
    const filtering = Boolean(state.search || state.group);
    const focused = upstreamTargets.length > 0;
    const highlightedNodes = new Set();
    for (const [id, element] of nodeElements) {
      // An upstream view shows every retained ancestor at full opacity.
      // Selecting an ancestor inspects it without changing the filter's focus.
      const selected = state.selected.has(id);
      const highlighted = focused ? matching.has(id) || selected
        : (matching.has(id) && (!state.selected.size || filtering)) || neighborhood.has(id);
      element.classList.toggle("is-muted", !highlighted);
      progressBubbles.get(id)?.classList.toggle("is-muted", !highlighted);
      targetReadEyes.get(id)?.classList.toggle("is-muted", !highlighted);
      element.classList.toggle("is-selected", selected);
      element.classList.toggle("is-match", filtering && matching.has(id) && !selected);
      element.setAttribute("aria-pressed", String(selected));
      if (highlighted) {
        highlightedNodes.add(id);
      }
    }
    for (const edge of graph.edges) {
      const element = edgeElements.get(`${edge.from}->${edge.to}`);
      if (element) {
        const related = state.selected.has(edge.from) || state.selected.has(edge.to);
        const muted = !focused && state.selected.size && !filtering ? !related
          : !highlightedNodes.has(edge.from) || !highlightedNodes.has(edge.to);
        element.classList.toggle("is-muted", muted);
        element.classList.toggle("is-related", related);
      }
    }
    const highlightedGroups = new Set();
    for (const id of highlightedNodes) {
      let groupId = nodes.get(id)?.groupId;
      const visited = new Set();
      while (groupId && !visited.has(groupId)) {
        visited.add(groupId);
        highlightedGroups.add(groupId);
        groupId = groups.get(groupId)?.parentId;
      }
    }
    for (const [id, element] of groupElements) {
      const selected = groups.get(id)?.key === state.inspectedGroup;
      element.classList.toggle("is-muted", !highlightedGroups.has(id) && !selected);
      element.classList.toggle("is-group-selected", selected);
      element.setAttribute("aria-pressed", String(selected));
    }
    if (overview) {
      const shown = new Set();
      for (const box of overview.boxes) {
        const element = overviewElements.get(box.id);
        const selected = box.key !== null && box.key === state.inspectedGroup;
        const matches = box.targets.some((target) => matching.has(target.id))
          || (state.search && !state.group && box.label.toLowerCase().includes(state.search));
        const visible = !filtering || matches || selected;
        if (visible) shown.add(box.id);
        element?.classList.toggle("is-muted", !visible);
        element?.classList.toggle("is-group-selected", selected);
        element?.setAttribute("aria-pressed", String(selected));
      }
      for (const edge of overview.edges) edgeElements.get(edge.from + "->" + edge.to)
        ?.classList.toggle("is-muted", !shown.has(edge.from) || !shown.has(edge.to));
    }
    const filterSummary = elements["filter-summary"];
    filterSummary.textContent = filtering
      ? `${matching.size} of ${nodes.size} displayed targets match; ${state.selected.size} selected`
      : focused ? `Filter keeps ${upstreamTargets.length} focus ${upstreamTargets.length === 1 ? "target" : "targets"} and ${nodes.size - upstreamTargets.length} upstream dependencies`
        : state.selected.size ? `${state.selected.size} ${state.selected.size === 1 ? "target" : "targets"} selected; direct dependencies and dependents highlighted`
          : "";
    filterSummary.hidden = !filterSummary.textContent;
    scheduleActivityFocus();
  }

  function selectTarget(id, toggle = false) {
    state.inspectedGroup = null;
    if (!nodes.has(id)) {
      state.selected.clear();
      state.inspected = null;
    } else if (toggle) {
      if (state.selected.has(id)) {
        state.selected.delete(id);
        if (state.inspected === id) {
          state.inspected = [...state.selected].at(-1) || null;
        }
      } else {
        state.selected.add(id);
        state.inspected = id;
      }
    } else {
      state.selected = new Set([id]);
      state.inspected = id;
    }
    updateSelection();
  }

  function selectGroup(key) {
    if (fullGroups.has(key)) {
      state.inspectedGroup = key;
      updateSelection();
    }
  }

  function restoreSelection(names, inspectedName) {
    const byName = new Map(graph.nodes.map((node) => [node.name, node.id]));
    state.selected = new Set(names.map((name) => byName.get(name)).filter((id) => id !== undefined));
    const inspected = byName.get(inspectedName);
    state.inspected = state.selected.has(inspected) ? inspected : [...state.selected].at(-1) || null;
    updateSelection();
  }

  function updateSelection() {
    const node = nodes.get(state.inspected);
    const group = fullGroups.get(state.inspectedGroup);
    const names = selectedTargetNames();
    elements["inspector-title"].textContent = group ? "SUBPIPELINE LAYOUT" : "TARGET INSPECTOR";
    elements["inspector-empty"].hidden = Boolean(node || group);
    elements["target-details"].hidden = !node || Boolean(group);
    elements["group-details"].hidden = !group;
    elements["clear-selection"].hidden = !node || Boolean(group);
    elements["back-to-targets"].hidden = !group;
    elements["upstream-only"].disabled = state.busy || !names.length || matchesUpstreamFilter(names);
    elements["selection-count"].textContent = `${names.length} ${names.length === 1 ? "target" : "targets"} selected`;
    elements["selected-targets"].replaceChildren();
    for (const name of names) {
      const item = document.createElement("li");
      item.textContent = name;
      elements["selected-targets"].appendChild(item);
    }
    if (node) {
      elements["target-name"].textContent = node.name;
      elements["target-description"].textContent = node.description || "";
      elements["target-description"].hidden = !node.description;
      const outputClassLabel = objectTypeLabel(node);
      elements["target-output-class"].textContent = outputClassLabel;
      elements["target-output-class"].hidden = !outputClassLabel;
      elements["target-class-warning"].textContent = node.classWarning || "";
      elements["target-class-warning"].hidden = !node.classWarning;
      const displayStatus = globalThis.TarboristGraphModel.graphNodeStatus(node);
      elements["target-status"].textContent = globalThis.TarboristGraphModel.targetStatusAppearance(displayStatus, graph.graphSource).label;
      const cancellation = globalThis.TarboristGraphModel.cancellationDescription(node);
      const cancellationText = [cancellation, node.predictedCancellation ? "Recorded status: " + node.status : ""].filter(Boolean).join("\n");
      elements["target-status"].title = cancellationText;
      elements["target-cancellation"].textContent = cancellationText;
      elements["target-cancellation"].hidden = !cancellationText;
      const currentStatus = pipelineRun.state === "running"
        ? globalThis.TarboristGraphModel.graphRunStyles(graph, pipelineRun).states.get(node.id) : undefined;
      const error = globalThis.TarboristGraphModel.targetErrorDescription(node, currentStatus);
      elements["target-error"].textContent = error;
      elements["target-error"].hidden = !error;
      elements["target-group"].textContent = groupPath(node.groupId);
      elements["target-location"].textContent = node.file
        ? `${relativeFile(node.file)}:${node.line || 1}:${node.character || 1}`
        : "No static source location";
      elements["target-location"].title = node.file || "";
      elements["target-origin"].textContent = node.generated ? "Generated target" : "Direct target";
      elements["target-command"].textContent = node.command || "Command unavailable in static analysis.";
      elements["open-source"].disabled = !node.file;
      elements["open-source"].title = !node.file ? "No source definition was found for this target."
        : vscode ? "Open this target's definition" : "Open this target's definition in Positron";
      const upstream = graph.edges.filter((edge) => edge.to === node.id).map((edge) => nodes.get(edge.from)).filter(Boolean);
      const downstream = graph.edges.filter((edge) => edge.from === node.id).map((edge) => nodes.get(edge.to)).filter(Boolean);
      elements["upstream-count"].textContent = String(upstream.length);
      elements["downstream-count"].textContent = String(downstream.length);
      for (const [direction, neighbors] of [["upstream", upstream], ["downstream", downstream]]) {
        const list = elements[`${direction}-list`];
        list.replaceChildren();
        if (!neighbors.length) {
          const item = document.createElement("li");
          item.className = "empty-neighbors";
          item.textContent = "None";
          list.appendChild(item);
        }
        for (const neighbor of neighbors) {
          const item = document.createElement("li");
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = neighbor.name;
          button.addEventListener("click", (event) => selectTarget(neighbor.id, event.shiftKey));
          item.appendChild(button);
          list.appendChild(item);
        }
      }
    }
    updateLayoutControls();
    saveState();
    updateHighlight();
  }

  function updateLayoutControls() {
    const [startSide, endSide] = { LR: ["left", "right"], TB: ["top", "bottom"], RL: ["right", "left"], BT: ["bottom", "top"] }[renderOptions.direction];
    const pinned = Boolean(renderOptions.startGroup || renderOptions.endGroup);
    const widths = Object.entries(renderOptions.groupColumns);
    const visibleKeys = new Set(graph.groups.map((group) => group.key));
    const layoutDescriptions = [];
    for (const [side, key] of [[startSide, renderOptions.startGroup], [endSide, renderOptions.endGroup]]) {
      const group = fullGroups.get(key);
      if (group) {
        layoutDescriptions.push(`${side[0].toUpperCase()}${side.slice(1)}: ${group.label}${visibleKeys.has(key) ? "" : " (hidden)"}`);
      }
    }
    for (const [key, columns] of widths) {
      const group = fullGroups.get(key);
      if (group) {
        layoutDescriptions.push(`${group.label}: ${columns} ${columns === 1 ? "column" : "columns"}${visibleKeys.has(key) ? "" : " (hidden)"}`);
      }
    }
    if (renderOptions.subpipelinesOnly) layoutDescriptions.unshift("Detailed pins and columns apply when expanded");
    elements["layout-summary"].hidden = !layoutDescriptions.length;
    elements["layout-summary"].textContent = layoutDescriptions.join("; ");
    elements["clear-pins"].hidden = !pinned;
    elements["clear-pins"].disabled = state.busy;
    elements["reset-layout"].disabled = state.busy || (!pinned && !widths.length && !renderOptions.graphWidth && renderOptions.direction === "LR");
    elements["graph-width"].value = renderOptions.graphWidth || "";
    elements["graph-width"].disabled = state.busy;
    elements["apply-graph-width"].disabled = state.busy;
    elements["clear-graph-width"].disabled = state.busy || !renderOptions.graphWidth;
    elements["graph-width-result"].hidden = !widthInfo;
    elements["graph-width-result"].textContent = "";
    if (widthInfo) {
      const actual = Math.round(widthInfo.actual).toLocaleString("en-US");
      const requested = widthInfo.requested.toLocaleString("en-US");
      let message = `Drawing width: ${actual} px; requested ${requested} px.`;
      if (widthInfo.reason === "natural-minimum") {
        message += " The natural layout is wider, so it keeps its original size.";
      } else if (widthInfo.reason === "no-horizontal-room") {
        message += " This layout has no horizontal gaps to expand.";
      } else if (widthInfo.limited) {
        message += " The requested width could not be reached with additional spacing.";
      }
      elements["graph-width-result"].textContent = message;
    }
    elements["subpipelines-only"].setAttribute("aria-pressed", String(Boolean(renderOptions.subpipelinesOnly)));
    elements["subpipelines-only"].disabled = state.busy;
    elements["flow-direction"].disabled = state.busy;
    if (!state.busy) {
      elements["flow-direction"].value = renderOptions.direction;
    }
    const group = fullGroups.get(state.inspectedGroup);
    elements["pin-start"].textContent = `Pin ${startSide}`;
    elements["pin-end"].textContent = `Pin ${endSide}`;
    elements["pin-start"].disabled = state.busy || Boolean(renderOptions.subpipelinesOnly) || !group || renderOptions.startGroup === group.key;
    elements["pin-end"].disabled = state.busy || Boolean(renderOptions.subpipelinesOnly) || !group || renderOptions.endGroup === group.key;
    elements["clear-group-pin"].disabled = state.busy || Boolean(renderOptions.subpipelinesOnly) || !group
      || (renderOptions.startGroup !== group.key && renderOptions.endGroup !== group.key);
    elements["group-columns"].disabled = state.busy || Boolean(renderOptions.subpipelinesOnly) || !group;
    elements["group-columns"].value = group ? renderOptions.groupColumns[group.key] || "" : "";
    elements["apply-group-width"].disabled = state.busy || Boolean(renderOptions.subpipelinesOnly) || !group;
    elements["clear-group-width"].disabled = state.busy || Boolean(renderOptions.subpipelinesOnly) || !group || !renderOptions.groupColumns[group.key];
    if (!group) {
      return;
    }
    elements["selected-group-name"].textContent = group.label;
    elements["selected-group-visibility"].textContent = visibleKeys.has(group.key) ? "Shown in graph" : "Hidden by filter";
    elements["selected-group-location"].textContent = group.file
      ? `${relativeFile(group.file)}:${group.line || 1}:${group.character || 1}` : "No static source location";
    elements["selected-group-location"].title = group.file || "";
    elements["selected-group-pin"].textContent = renderOptions.startGroup === group.key ? `Pinned ${startSide}`
      : renderOptions.endGroup === group.key ? `Pinned ${endSide}` : "Automatic placement";
    let count = 0;
    for (const node of graph.nodes) {
      let groupId = node.groupId;
      const visited = new Set();
      while (groups.has(groupId) && !visited.has(groupId)) {
        visited.add(groupId);
        const ancestor = groups.get(groupId);
        if (ancestor.key === group.key) {
          count += 1;
          break;
        }
        groupId = ancestor.parentId;
      }
    }
    const box = overview?.boxes.find((candidate) => candidate.key === group.key);
    const progress = box && globalThis.TarboristGraphModel.subpipelineProgress(box, pipelineRun, graph.graphSource);
    elements["selected-group-count"].textContent = `${count} displayed ${count === 1 ? "target" : "targets"}, including nested subpipelines.`
      + (progress ? ` ${progress.remaining} remaining.` : "");
  }

  function setBusy(busy) {
    state.busy = busy;
    if (busy) {
      closeContextMenu(true);
    }
    viewport.setAttribute("aria-busy", String(busy));
    elements["target-search"].disabled = busy;
    elements["group-filter"].disabled = busy;
    elements["export-dot"].disabled = busy || (!vscode && !dot);
    elements["export-svg"].disabled = busy || !svg;
    elements["show-all"].disabled = busy;
    elements["upstream-only"].disabled = busy || !state.selected.size || matchesUpstreamFilter(selectedTargetNames());
    elements["refresh"].disabled = busy || !vscode;
    updateLayoutControls();
  }

  function showStatus(message, error = false) {
    elements["graph-status"].textContent = message;
    elements["graph-status"].hidden = !message;
    elements["graph-status"].classList.toggle("is-error", error);
  }

  function setViewBox(next, closeMenu = true) {
    if (!svg) {
      return;
    }
    if (closeMenu) closeContextMenu(true);
    viewBox = next;
    svg.setAttribute("viewBox", viewBox.join(" "));
    elements["zoom-level"].textContent = `${Math.round(100 * originalBox[2] / viewBox[2])}%`;
  }

  function cameraTargets() {
    if (overview) return [...overviewElements].filter(([id]) => overview.boxes.find((box)=>box.id===id)?.targets
      .some((target)=>nodeMatchesFilter(target) && (activeRunNodes.has(target.id) || targetReadNames.has(target.name))));
    return [...nodeElements].filter(([id]) => {
      const target = nodes.get(id);
      return nodeMatchesFilter(target) && (activeRunNodes.has(id) || targetReadNames.has(target.name));
    });
  }

  function cameraActivityKey(targets) {
    return JSON.stringify(targets.map(([id]) => nodes.get(id)?.name || id).sort());
  }

  function cancelActivityTween() {
    if (activityTweenFrame !== null) cancelAnimationFrame(activityTweenFrame);
    activityTweenFrame = null;
    cameraDestination = null;
  }

  function pauseActivityFocus() {
    if (!followActivity) return;
    pausedActivity = cameraActivityKey(cameraTargets());
    cancelActivityTween();
  }

  function activityViewBox(targets) {
    const { width, height } = svg.getBoundingClientRect();
    const root = svg.getScreenCTM();
    if (!root || width <= 0 || height <= 0) return null;
    const inverse = root.inverse();
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const [, element] of targets) {
      const shape = element.querySelector(".target-shape");
      const transform = shape?.getScreenCTM();
      if (!transform) continue;
      const matrix = inverse.multiply(transform);
      const { x, y, width: w, height: h } = shape.getBBox();
      // Transform all four corners into root SVG coordinates before taking
      // the union; Graphviz can translate and scale groups independently.
      for (const [u, v] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
        const px = matrix.a * u + matrix.c * v + matrix.e;
        const py = matrix.b * u + matrix.d * v + matrix.f;
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
        left = Math.min(left, px);
        right = Math.max(right, px);
        top = Math.min(top, py);
        bottom = Math.max(bottom, py);
      }
    }
    if (right <= left || bottom <= top) return null;
    const gutter = Math.min(30, width / 8, height / 8);
    // Give the read markers and the progress signs room above their nodes.
    top -= 26;
    const scale = Math.min(1.65, (width - 2 * gutter) / (right - left), (height - 2 * gutter) / (bottom - top));
    const w = width / scale, h = height / scale;
    return [(left + right - w) / 2, (top + bottom - h) / 2, w, h];
  }

  function animateActivityFocus(destination) {
    cancelActivityTween();
    if (reducedMotion.matches) {
      setViewBox(destination, false);
      return;
    }
    cameraDestination = destination;
    const from = viewBox.slice();
    const centerAt = (box, axis) => box[axis] + box[axis + 2] / 2;
    const svgBeingAnimated = svg;
    let start;
    const tick = (now) => {
      activityTweenFrame = null;
      if (svg !== svgBeingAnimated || document.hidden || !followActivity) {
        cameraDestination = null;
        return;
      }
      start ??= now;
      const time = Math.min(1, (now - start) / 650);
      const t = time < .5 ? 4 * time ** 3 : 1 - (-2 * time + 2) ** 3 / 2;
      const w = from[2] * (destination[2] / from[2]) ** t;
      const h = from[3] * (destination[3] / from[3]) ** t;
      const x = centerAt(from, 0) + (centerAt(destination, 0) - centerAt(from, 0)) * t;
      const y = centerAt(from, 1) + (centerAt(destination, 1) - centerAt(from, 1)) * t;
      setViewBox(time === 1 ? destination : [x - w / 2, y - h / 2, w, h], false);
      if (time < 1) activityTweenFrame = requestAnimationFrame(tick);
      else cameraDestination = null;
    };
    activityTweenFrame = requestAnimationFrame(tick);
  }

  function scheduleActivityFocus() {
    if (!vscode || !followActivity || activityCheckFrame !== null) return;
    activityCheckFrame = requestAnimationFrame(() => {
      activityCheckFrame = null;
      if (!followActivity || document.hidden || !svg || state.busy || state.pan || state.contextMenu ||
          elements["graph-help"].open) return;
      const targets = cameraTargets();
      const key = cameraActivityKey(targets);
      if (key === pausedActivity) return;
      pausedActivity = null;
      const destination = targets.length ? activityViewBox(targets) : null;
      if (!destination) {
        cancelActivityTween();
        return;
      }
      const current = cameraDestination ?? viewBox;
      if (destination.some((value, i) => Math.abs(value - current[i]) > .25))
        animateActivityFocus(destination);
    });
  }

  function fitGraph() {
    pauseActivityFocus();
    setViewBox(originalBox.slice());
  }

  function pointAt(clientX, clientY) {
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  }

  function zoom(factor, anchor) {
    if (!svg) {
      return;
    }
    pauseActivityFocus();
    const minWidth = Math.min(viewBox[2], originalBox[2] * .015);
    const maxWidth = Math.max(viewBox[2], originalBox[2] * 8);
    const width = Math.min(maxWidth, Math.max(minWidth, viewBox[2] * factor));
    const ratio = width / viewBox[2];
    const center = anchor || { x: viewBox[0] + viewBox[2] / 2, y: viewBox[1] + viewBox[3] / 2 };
    setViewBox([
      center.x + (viewBox[0] - center.x) * ratio,
      center.y + (viewBox[1] - center.y) * ratio,
      width,
      viewBox[3] * ratio
    ]);
  }

  function download(contents, mime, extension) {
    const suffix = upstreamTargets.length > 1 ? `-upstream-${upstreamTargets.length}-targets`
      : upstreamTargets.length ? `-upstream-${upstreamTargets[0].replace(/[^A-Za-z0-9_.-]/g, "_")}` : "";
    const url = URL.createObjectURL(new Blob([contents], { type: mime }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `pipeline${suffix}.${extension}`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderStandaloneGraph(source, graphWidth) {
    if (!payload.layoutWorkerText) {
      return Promise.reject(new Error("The offline graph renderer is unavailable. Regenerate this HTML with the current tarborist CLI."));
    }
    if (!layoutWorker) {
      const url = URL.createObjectURL(new Blob([payload.layoutWorkerText], { type: "text/javascript" }));
      try {
        layoutWorker = new Worker(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      layoutWorker.onmessage = ({ data }) => {
        if (!pendingLayout || data.id !== pendingLayout.id) {
          return;
        }
        const task = pendingLayout;
        pendingLayout = null;
        if (data.error) {
          task.reject(new Error(data.error));
        } else {
          task.resolve({ dot: data.dot, svg: data.svg, widthInfo: data.widthInfo });
        }
      };
      layoutWorker.onerror = (event) => {
        pendingLayout?.reject(new Error(event.message || "Unable to lay out the graph."));
        pendingLayout = null;
        layoutWorker.terminate();
        layoutWorker = null;
      };
    }
    return new Promise((resolve, reject) => {
      const id = ++layoutRequest;
      pendingLayout = { id, resolve, reject };
      layoutWorker.postMessage({ id, dot: source, graphWidth });
    });
  }

  async function setUpstreamFilter(names) {
    if (state.busy || matchesUpstreamFilter(names)) {
      return;
    }
    state.search = "";
    state.group = "";
    elements["target-search"].value = "";
    elements["group-filter"].value = "";
    await updateGraph(names, renderOptions, "filter");
  }

  async function setLayout(changes) {
    const options = { ...renderOptions, ...changes };
    const sameWidths = Object.keys(options.groupColumns).length === Object.keys(renderOptions.groupColumns).length
      && Object.entries(options.groupColumns).every(([key, columns]) => renderOptions.groupColumns[key] === columns);
    if (state.busy || (sameWidths && ["direction", "startGroup", "endGroup", "graphWidth"].every((key) => options[key] === renderOptions[key])
      && Boolean(options.subpipelinesOnly) === Boolean(renderOptions.subpipelinesOnly))) {
      return;
    }
    await updateGraph(upstreamTargets.slice(), options, "layout");
  }

  function applyGroupWidth() {
    if (state.busy || !fullGroups.has(state.inspectedGroup) || !elements["group-columns"].reportValidity()) {
      return;
    }
    const groupColumns = { ...renderOptions.groupColumns };
    const value = elements["group-columns"].value;
    if (value === "") {
      delete groupColumns[state.inspectedGroup];
    } else {
      groupColumns[state.inspectedGroup] = Number(value);
    }
    void setLayout({ groupColumns });
  }

  function applyGraphWidth() {
    if (!state.busy && elements["graph-width"].reportValidity()) {
      const value = elements["graph-width"].value;
      void setLayout({ graphWidth: value === "" ? null : Number(value) });
    }
  }

  async function updateGraph(names, options, action) {
    let nextOptions;
    try {
      nextOptions = globalThis.TarboristGraphModel.validateGraphLayout(fullGraph, options);
    } catch (error) {
      updateLayoutControls();
      showStatus(`Unable to update the layout: ${error.message || String(error)}`, true);
      return;
    }
    saveState();
    setBusy(true);
    showStatus(action === "layout" ? "Updating the pipeline layout..."
      : names.length ? "Laying out the selected targets and their upstream dependencies..." : "Restoring the complete pipeline...");
    if (vscode) {
      vscode.postMessage(action === "filter" ? { type: "setUpstreamFilter", names } : {
        type: "setLayout", direction: nextOptions.direction, startGroup: nextOptions.startGroup,
        endGroup: nextOptions.endGroup, groupColumns: nextOptions.groupColumns, graphWidth: nextOptions.graphWidth,
        subpipelinesOnly: Boolean(nextOptions.subpipelinesOnly)
      });
      return;
    }
    try {
      const nextGraph = globalThis.TarboristGraphModel.filterGraphUpstream(fullGraph, names);
      const nextDot = globalThis.TarboristGraphModel.buildGraphDot(nextGraph, nextOptions);
      const layout = await renderStandaloneGraph(nextDot, nextOptions.graphWidth);
      const parsed = new DOMParser().parseFromString(layout.svg, "image/svg+xml");
      if (parsed.querySelector("parsererror") || parsed.documentElement.localName !== "svg") {
        throw new Error("The renderer did not return a valid SVG image.");
      }
      const selectedNames = selectedTargetNames();
      const inspectedName = nodes.get(state.inspected)?.name;
      const replacement = document.importNode(parsed.documentElement, true);
      if (svg) {
        svg.replaceWith(replacement);
      } else {
        viewport.prepend(replacement);
      }
      svg = replacement;
      graph = nextGraph;
      dot = layout.dot;
      widthInfo = layout.widthInfo;
      renderOptions = nextOptions;
      mountGraph();
      restoreSelection(selectedNames, inspectedName);
      showStatus("");
    } catch (error) {
      showStatus(`Unable to update the graph: ${error.message || String(error)}`, true);
    } finally {
      setBusy(false);
      updateHighlight();
    }
  }

  function graphLegendItem(label, color, liveClass) {
    const item = document.createElement("span");
    item.className = liveClass ? "legend-item run-legend " + liveClass : "legend-item";
    item.hidden = !!liveClass;
    const swatch = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    swatch.setAttribute("viewBox", "0 0 12 12");
    swatch.setAttribute("aria-hidden", "true");
    const chip = document.createElementNS(swatch.namespaceURI, "rect");
    for (const [key, value] of Object.entries({ x: 1, y: 1, width: 10, height: 10, rx: 2, fill: color })) {
      chip.setAttribute(key, value);
    }
    swatch.appendChild(chip);
    item.append(swatch, document.createTextNode(label));
    return item;
  }

  function mountGraph() {
    cancelActivityTween();
    const alreadyVisible = new Set([...progressBubbles.keys()].map((id) => nodes.get(id)?.name));
    progressBubbles.clear();
    progressLayer?.remove();
    progressLayer = undefined;
    targetReadEyes.clear();
    targetReadLayer?.remove();
    targetReadLayer = undefined;
    closeContextMenu(true);
    nodes = new Map(graph.nodes.map((node) => [node.id, node]));
    groups = new Map(graph.groups.map((group) => [group.id, group]));
    upstreamTargets = graph.upstreamTargets || (graph.upstreamTarget ? [graph.upstreamTarget] : []);
    nodeElements.clear();
    edgeElements.clear();
    groupElements.clear();
    overviewElements.clear();
    overview = null;
    finishPan();
    elements["pipeline-summary"].textContent = `${relativeFile(graph.rootFile)} / ${upstreamTargets.length ? `${nodes.size} of ${fullGraph.nodes.length}` : nodes.size} targets / ${graph.edges.length} dependencies / ${groups.size} subpipelines`;
    elements["empty-graph"].hidden = nodes.size > 0;
    svg?.toggleAttribute("hidden", nodes.size === 0);
    const legend = elements["graph-legend"];
    legend.hidden = nodes.size === 0;
    legend.replaceChildren();
    if (nodes.size) {
      for (const status of new Set(graph.nodes.map(globalThis.TarboristGraphModel.graphNodeStatus))) {
        const { label, color } = globalThis.TarboristGraphModel.targetStatusAppearance(status, graph.graphSource);
        legend.append(graphLegendItem(label, color));
      }
      if (graph.nodes.some((node) => node.cancelGuard)) {
        const guardLegend = document.createElement("span");
        guardLegend.className = "legend-item";
        guardLegend.textContent = "? Cancellation guard";
        guardLegend.title = "Hover over the target to see whether its guard resolves statically.";
        legend.append(guardLegend);
      }
      legend.append(graphLegendItem("Completed this run", "#DCF0E2", "legend-run-completed"),
        graphLegendItem("Up to date (skipped)", "#D4E8FF", "legend-run-cached"));
    }
    elements["upstream-banner"].hidden = !upstreamTargets.length;
    elements["upstream-focus"].textContent = upstreamTargets.length ? `Upstream of ${upstreamTargets.join(", ")}` : "";
    elements["upstream-focus"].title = elements["upstream-focus"].textContent;
    elements["upstream-summary"].textContent = `${nodes.size} of ${fullGraph.nodes.length} targets shown; ${fullGraph.nodes.length - nodes.size} hidden.`;
    elements["export-dot"].title = upstreamTargets.length ? "Export this upstream graph as Graphviz source" : "Export the complete graph as Graphviz source";
    elements["export-svg"].title = upstreamTargets.length ? "Export this upstream graph as a vector image" : "Export the complete graph as a vector image";
    elements["fit-graph"].title = "Fit the displayed graph (0)";
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "All subpipelines";
    elements["group-filter"].replaceChildren(defaultOption);
    for (const group of graph.groups) {
      const option = document.createElement("option");
      option.value = group.id;
      option.textContent = groupPath(group.id);
      elements["group-filter"].appendChild(option);
    }
    if (graph.nodes.some((node) => !node.groupId)) {
      const option = document.createElement("option");
      option.value = "__ungrouped__";
      option.textContent = "Ungrouped";
      elements["group-filter"].appendChild(option);
    }
    elements["group-filter"].value = state.group;
    if (!svg) {
      updatePipelineRun();
      return;
    }
    originalBox = svg.getAttribute("viewBox").split(/[ ,]+/).map(Number);
    // Reserve room above the first row for live annotations on interactive views.
    if (vscode) {
      originalBox[1] -= 26;
      originalBox[3] += 26;
      svg.setAttribute("viewBox", originalBox.join(" "));
    }
    viewBox = originalBox.slice();
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("aria-label", upstreamTargets.length ? `Upstream dependencies of ${upstreamTargets.join(", ")}` : "Pipeline targets");
    elements["zoom-level"].textContent = "100%";
    if (renderOptions.subpipelinesOnly) {
      mountOverview();
      svg.setAttribute("aria-label", "Subpipeline dependency overview");
    }
    for (const element of svg.querySelectorAll(".node")) {
      const title = element.querySelector("title");
      const id = element.dataset.targetId || title?.textContent;
      if (!nodes.has(id)) {
        continue;
      }
      nodeElements.set(id, element);
      // Graphviz wraps nodes with a tooltip in a nested SVG anchor.
      const wrapper = element.querySelector(":scope > g > a");
      wrapper?.removeAttributeNS("http://www.w3.org/1999/xlink", "title");
      wrapper?.removeAttribute("title");
      element.querySelector("path, polygon, ellipse, rect")?.classList.add("target-shape");
      element.setAttribute("tabindex", "0");
      element.setAttribute("role", "button");
      const node = nodes.get(id);
      element.dataset.targetId = id;
      element.setAttribute("aria-label", `Inspect target ${node.name}`);
      updateTargetTooltip(node, element);
      element.setAttribute("aria-haspopup", "menu");
      element.setAttribute("aria-expanded", "false");
      element.setAttribute("aria-controls", "target-context-menu");
      element.setAttribute("aria-keyshortcuts", "Shift+F10");
      element.addEventListener("click", (event) => {
        if (event.button === 0) {
          selectTarget(id, event.shiftKey);
        }
      });
      element.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const keyboard = event.clientX === 0 && event.clientY === 0;
        openContextMenu(id, keyboard ? undefined : event.clientX, keyboard ? undefined : event.clientY);
      });
      element.addEventListener("dblclick", (event) => {
        if (!event.shiftKey) {
          openTargetDefinition(nodes.get(id));
        }
      });
      element.addEventListener("keydown", (event) => {
        if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
          event.preventDefault();
          event.stopPropagation();
          openContextMenu(id);
        } else if (event.key === "Enter") {
          event.preventDefault();
          selectTarget(id, event.shiftKey);
        }
      });
    }
    for (const element of svg.querySelectorAll(".edge")) {
      edgeElements.set(element.querySelector("title")?.textContent, element);
      const path = element.querySelector("path");
      if (!path?.getAttribute("d")) {
        continue;
      }
      // Graphviz emits dependency paths from the upstream node to the arrowhead.
      const ns = svg.namespaceURI;
      const dot = document.createElementNS(ns, "circle");
      dot.setAttribute("class", "flow-dot");
      dot.setAttribute("r", "2.5");
      dot.setAttribute("aria-hidden", "true");
      const motion = document.createElementNS(ns, "animateMotion");
      motion.setAttribute("path", path.getAttribute("d"));
      motion.setAttribute("dur", `${Math.max(1.4, path.getTotalLength() / 68)}s`);
      motion.setAttribute("repeatCount", "indefinite");
      dot.appendChild(motion);
      element.appendChild(dot);
    }
    addDispatchPattern();
    addOutputBadges();
    updateTargetReadEyes();
    drawTargetProgress(alreadyVisible);
    updatePipelineRun();
    for (const element of svg.querySelectorAll(".cluster")) {
      const id = element.querySelector("title")?.textContent.replace(/^cluster_/, "");
      if (groups.has(id)) {
        const group = groups.get(id);
        groupElements.set(id, element);
        element.setAttribute("tabindex", "0");
        element.setAttribute("role", "button");
        element.setAttribute("aria-label", `Select subpipeline ${group.label}`);
        element.addEventListener("click", (event) => {
          if (event.target.closest(".node") || event.target.closest(".cluster") !== element) {
            return;
          }
          event.stopPropagation();
          selectGroup(group.key);
        });
        element.addEventListener("keydown", (event) => {
          if (event.target === element && event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();
            selectGroup(group.key);
          }
        });
      }
    }
    updateFlowMotion();
  }

  function updateAnalysisNotice() {
    elements["graph-mode"].textContent = graph.graphSource === "network" ? "TARGETS NETWORK" : "SOURCE PREVIEW";
    elements["analysis-note"].textContent = graph.graphSource === "network"
      ? "Dependencies and statuses come from the supplied targets network. Subpipeline groups come from source structure."
      : "Static dependency preview. Build colors show the last recorded result; they do not certify that a target is up to date.";
    elements["refresh"].title = vscode ? "Rebuild the graph from the current pipeline" : "Refresh is available inside Positron or VS Code";
    elements["source-navigation-help"].hidden = Boolean(vscode);
    elements["analysis-notice"].hidden = !graph.partial && !(graph.diagnostics || []).length;
    elements["analysis-title"].textContent = graph.partial ? "Partial static analysis" : "Analysis diagnostics";
    elements["analysis-description"].textContent = !graph.partial
      ? "Review the reported pipeline issues below."
      : graph.graphSource === "network"
        ? "The supplied network is shown, but some source groups or source locations may be unresolved."
        : "Some pipeline expressions could not be resolved statically. The visible graph may omit targets or dependencies.";
    elements["diagnostics-list"].replaceChildren();
    for (const diagnostic of graph.diagnostics || []) {
      const item = document.createElement("li");
      const message = document.createElement("span");
      message.textContent = diagnostic.message;
      item.appendChild(message);
      if (diagnostic.file) {
        const location = document.createElement("span");
        location.className = "diagnostic-location";
        location.textContent = `${relativeFile(diagnostic.file)}:${diagnostic.line || 1}:${diagnostic.character || 1}`;
        item.appendChild(location);
      }
      elements["diagnostics-list"].appendChild(item);
    }
  }


  viewport.addEventListener("wheel", (event) => {
    if (svg) {
      event.preventDefault();
      zoom(Math.exp(Math.max(-.4, Math.min(.4, event.deltaY * .001))), pointAt(event.clientX, event.clientY));
    }
  }, { passive: false });
  function finishPan() {
    const pan = state.pan;
    if (!pan) return;
    state.pan = null;
    state.suppressGraphClick = pan.moved || pan.withSpace;
    viewport.classList.remove("is-panning");
    if (viewport.hasPointerCapture(pan.pointerId)) {
      viewport.releasePointerCapture(pan.pointerId);
    }
  }

  function releaseSpace() {
    const gesture = spaceGesture;
    spaceGesture = undefined;
    viewport.classList.remove("is-space-pan");
    if (state.pan?.withSpace) finishPan();
    return gesture;
  }

  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space" || event.ctrlKey || event.metaKey || event.altKey
        || event.target.closest?.('input, textarea, select, button, a[href], [contenteditable]:not([contenteditable="false"])')) return;
    const inGraph = viewport.contains(event.target);
    if (!inGraph && !viewport.matches(":hover")) return;
    event.preventDefault();
    if (!spaceGesture && !event.repeat) {
      // Space still activates a focused target or group when there is no drag.
      spaceGesture = { focused: inGraph ? event.target.closest?.(".node, .cluster") : null, used: false };
      viewport.classList.add("is-space-pan");
    }
  });
  document.addEventListener("keyup", (event) => {
    if (event.code !== "Space" || !spaceGesture) return;
    const { focused, used } = releaseSpace();
    if (!used && focused && focused === document.activeElement && viewport.contains(focused)) {
      state.suppressGraphClick = false;
      focused.dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: event.shiftKey }));
    }
  });
  window.addEventListener("blur", () => {
    releaseSpace();
    finishPan();
  });

  viewport.addEventListener("pointerdown", (event) => {
    if (state.pan) return;
    state.suppressGraphClick = false;
    if (!svg || event.button !== 0 || (!spaceGesture && event.target.closest(".node"))) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    state.pan = { pointerId: event.pointerId, x: event.clientX, y: event.clientY,
      box: viewBox.slice(), matrix: matrix.inverse(), moved: false, withSpace: Boolean(spaceGesture) };
    if (spaceGesture) {
      spaceGesture.used = true;
      event.preventDefault();
      viewport.setPointerCapture(event.pointerId);
    } else {
      pauseActivityFocus();
    }
  });
  viewport.addEventListener("pointermove", (event) => {
    const pan = state.pan;
    if (!pan || pan.pointerId !== event.pointerId) return;
    if (!(event.buttons & 1)) {
      finishPan();
      return;
    }
    const dx = event.clientX - pan.x;
    const dy = event.clientY - pan.y;
    if (!pan.moved && Math.hypot(dx, dy) < 4) return;
    if (!pan.moved) {
      pan.moved = true;
      pauseActivityFocus();
      if (!viewport.hasPointerCapture(event.pointerId)) viewport.setPointerCapture(event.pointerId);
      viewport.classList.add("is-panning");
    }
    setViewBox([
      pan.box[0] - dx * pan.matrix.a - dy * pan.matrix.c,
      pan.box[1] - dx * pan.matrix.b - dy * pan.matrix.d,
      pan.box[2],
      pan.box[3]
    ]);
  });
  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    viewport.addEventListener(eventName, (event) => {
      if (state.pan?.pointerId === event.pointerId) finishPan();
    });
  }
  viewport.addEventListener("click", (event) => {
    if (state.suppressGraphClick) {
      event.preventDefault();
      event.stopPropagation();
      state.suppressGraphClick = false;
    }
  }, true);
  viewport.addEventListener("keydown", (event) => {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoom(.8);
    } else if (event.key === "-") {
      event.preventDefault();
      zoom(1.25);
    } else if (event.key === "0") {
      event.preventDefault();
      fitGraph();
    } else if (event.key === "Escape") {
      if (state.inspectedGroup) {
        state.inspectedGroup = null;
        updateSelection();
      } else {
        selectTarget(null);
      }
    }
  });
  elements["target-search"].addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    saveState();
    updateHighlight();
  });
  elements["target-search"].addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const match = graph.nodes.find(nodeMatchesFilter);
      if (match) {
        event.preventDefault();
        selectTarget(match.id, event.shiftKey);
      }
    }
  });
  elements["group-filter"].addEventListener("change", (event) => {
    state.group = event.target.value;
    saveState();
    updateHighlight();
  });
  elements["clear-selection"].addEventListener("click", () => selectTarget(null));
  elements["back-to-targets"].addEventListener("click", () => {
    state.inspectedGroup = null;
    updateSelection();
  });
  elements["subpipelines-only"].addEventListener("click", () => {
    void setLayout({ subpipelinesOnly: !renderOptions.subpipelinesOnly });
  });
  elements["flow-direction"].addEventListener("change", (event) => {
    void setLayout({ direction: event.target.value });
  });
  elements["pin-start"].addEventListener("click", () => {
    if (state.inspectedGroup) {
      void setLayout({
        startGroup: state.inspectedGroup,
        endGroup: renderOptions.endGroup === state.inspectedGroup ? null : renderOptions.endGroup
      });
    }
  });
  elements["pin-end"].addEventListener("click", () => {
    if (state.inspectedGroup) {
      void setLayout({
        endGroup: state.inspectedGroup,
        startGroup: renderOptions.startGroup === state.inspectedGroup ? null : renderOptions.startGroup
      });
    }
  });
  elements["clear-group-pin"].addEventListener("click", () => {
    void setLayout({
      startGroup: renderOptions.startGroup === state.inspectedGroup ? null : renderOptions.startGroup,
      endGroup: renderOptions.endGroup === state.inspectedGroup ? null : renderOptions.endGroup
    });
  });
  elements["clear-pins"].addEventListener("click", () => { void setLayout({ startGroup: null, endGroup: null }); });
  elements["apply-group-width"].addEventListener("click", applyGroupWidth);
  elements["group-columns"].addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      applyGroupWidth();
    }
  });
  elements["clear-group-width"].addEventListener("click", () => {
    const groupColumns = { ...renderOptions.groupColumns };
    delete groupColumns[state.inspectedGroup];
    void setLayout({ groupColumns });
  });
  elements["apply-graph-width"].addEventListener("click", applyGraphWidth);
  elements["graph-width"].addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      applyGraphWidth();
    }
  });
  elements["clear-graph-width"].addEventListener("click", () => { void setLayout({ graphWidth: null }); });
  elements["reset-layout"].addEventListener("click", () => {
    void setLayout({ direction: "LR", startGroup: null, endGroup: null, groupColumns: {}, graphWidth: null });
  });
  elements["upstream-only"].addEventListener("click", () => {
    const names = selectedTargetNames();
    if (names.length) {
      void setUpstreamFilter(names);
    }
  });
  elements["show-all"].addEventListener("click", () => { void setUpstreamFilter([]); });
  const graphAppearance = elements["graph-appearance"];
  // Anchor to the summary without clipping the popover inside the graph pane.
  // Prefer opening below, flip above if that gives more room, and scroll only
  // when the menu cannot fit in the available viewport.
  function positionAppearanceOptions() {
    if (!graphAppearance.open) return;
    const menu = elements["appearance-options"];
    const anchor = graphAppearance.querySelector("summary").getBoundingClientRect();
    const margin = 8, gap = 6;
    if (anchor.bottom <= 0 || anchor.top >= window.innerHeight) {
      graphAppearance.open = false;
      return;
    }
    const below = Math.max(0, window.innerHeight - margin - anchor.bottom - gap);
    const above = Math.max(0, anchor.top - gap - margin);
    const width = menu.getBoundingClientRect().width;
    const naturalHeight = menu.scrollHeight + menu.offsetHeight - menu.clientHeight;
    const opensAbove = naturalHeight > below && above > below;
    menu.style.maxHeight = `${opensAbove ? above : below}px`;
    menu.style.left = `${Math.max(margin, Math.min(anchor.right - width, window.innerWidth - width - margin))}px`;
    menu.style.top = `${opensAbove ? anchor.top - gap - menu.getBoundingClientRect().height : anchor.bottom + gap}px`;
  }
  graphAppearance.addEventListener("toggle", positionAppearanceOptions);
  window.addEventListener("resize", positionAppearanceOptions);
  document.addEventListener("scroll", (event) => {
    if (!elements["appearance-options"].contains(event.target)) positionAppearanceOptions();
  }, true);
  const appearanceResizeObserver = new ResizeObserver(positionAppearanceOptions);
  appearanceResizeObserver.observe(elements["appearance-options"]);
  appearanceResizeObserver.observe(graphAppearance);
  document.addEventListener("pointerdown", (event) => {
    if (graphAppearance.open && !graphAppearance.contains(event.target)) graphAppearance.open = false;
  });
  graphAppearance.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !graphAppearance.open) return;
    event.preventDefault();
    event.stopPropagation();
    graphAppearance.open = false;
    graphAppearance.querySelector("summary").focus();
  });
  const graphHelp = elements["graph-help"];
  elements["open-graph-help"].addEventListener("click", () => {
    closeContextMenu();
    graphAppearance.open = false;
    cancelActivityTween();
    graphHelp.showModal();
  });
  elements["close-graph-help"].addEventListener("click", () => graphHelp.close());
  graphHelp.addEventListener("close", () => {
    elements["open-graph-help"].focus();
    scheduleActivityFocus();
  });
  elements["zoom-in"].addEventListener("click", () => zoom(.8));
  elements["zoom-out"].addEventListener("click", () => zoom(1.25));
  elements["fit-graph"].addEventListener("click", fitGraph);
  const followControl = elements["follow-activity"];
  elements["follow-activity-option"].hidden = !vscode;
  followControl.checked = followActivity;
  followControl.addEventListener("change", () => {
    followActivity = followControl.checked;
    pausedActivity = null;
    if (followActivity) scheduleActivityFocus();
    else cancelActivityTween();
    saveState();
  });
  const cameraResizeObserver = vscode ? new ResizeObserver(scheduleActivityFocus) : null;
  cameraResizeObserver?.observe(viewport);
  elements["open-source"].addEventListener("click", () => openTargetDefinition(nodes.get(state.inspected)));
  elements["context-open-source"].addEventListener("click", () => {
    const node = graph.nodes.find((target) => target.name === state.contextMenu?.name);
    if (node?.file) {
      closeContextMenu(true);
      openTargetDefinition(node);
    }
  });
  elements["target-context-menu"].addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeContextMenu(true);
    } else if (event.key === "Tab") {
      closeContextMenu(true);
    } else if (["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      elements["context-open-source"].focus({ preventScroll: true });
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (!elements["target-context-menu"].contains(event.target)) {
      closeContextMenu();
    }
  });
  window.addEventListener("resize", () => closeContextMenu(true));
  document.addEventListener("scroll", (event) => {
    if (!elements["target-context-menu"].contains(event.target)) {
      closeContextMenu(true);
    }
  }, true);
  elements["record-types"]?.addEventListener("click", () => vscode?.postMessage({ type: "recordObjectTypes" }));
  elements["refresh"].addEventListener("click", () => vscode?.postMessage({ type: "refresh" }));
  elements["export-dot"].addEventListener("click", () => {
    if (state.busy) {
      return;
    }
    if (vscode) {
      vscode.postMessage({ type: "exportDot" });
    } else if (dot) {
      download(dot, "text/vnd.graphviz;charset=utf-8", "dot");
    }
  });
  elements["export-svg"].addEventListener("click", () => {
    if (state.busy) {
      return;
    }
    if (vscode) {
      vscode.postMessage({ type: "exportSvg" });
    } else if (svg) {
      // The displayed SVG is a new layout of the filtered graph. Remove only
      // transient inspection styles and export its full, uncropped viewBox.
      const exported = svg.cloneNode(true);
      for (const element of exported.querySelectorAll(".flow-dot, .target-read-layer, .target-progress-layer, .target-inline-progress, #tarborist-dispatched-stripes")) {
        element.remove();
      }
      exported.setAttribute("viewBox", originalBox.join(" "));
      exported.setAttribute("width", `${originalBox[2]}pt`);
      exported.setAttribute("height", `${originalBox[3]}pt`);
      for (const element of exported.querySelectorAll("[class]")) {
        element.classList.remove("is-muted", "is-selected", "is-match", "is-related", "is-group-selected");
      }
      for (const element of exported.querySelectorAll('.node[role="button"], .cluster[role="button"]')) {
        for (const attribute of ["role", "tabindex", "aria-label", "aria-pressed", "aria-haspopup", "aria-expanded", "aria-controls", "aria-keyshortcuts"]) {
          element.removeAttribute(attribute);
        }
      }
      download(new XMLSerializer().serializeToString(exported), "image/svg+xml;charset=utf-8", "svg");
    }
  });
  elements["flow-animation"].addEventListener("click", () => {
    flowDots = !flowDots;
    updateFlowMotion();
    saveState();
  });
  reducedMotion.addEventListener("change", () => {
    updateFlowMotion();
    cancelActivityTween();
    scheduleActivityFocus();
  });
  document.addEventListener("visibilitychange", updateFlowMotion);
  elements["live-refresh"].hidden = !vscode;
  elements["live-refresh"].setAttribute("aria-pressed", String(liveRefresh));
  elements["live-refresh"].addEventListener("click", () => {
    const button = elements["live-refresh"];
    liveRefresh = !liveRefresh;
    button.setAttribute("aria-pressed", String(liveRefresh));
    saveState();
    vscode?.postMessage({ type: "setLiveRefresh", enabled: liveRefresh });
  });

  function requestPipelineRun() {
    if (!document.hidden) vscode?.postMessage({ type: "pipelineRunStatus" });
  }

  function displayCommand(entry, animate, repaint = true) {
    const index = entry ? commandEntries.indexOf(entry) : -1;
    selectedCommandNumber = entry?.number ?? null;
    elements["command-activity"].dataset.idle = String(!entry);
    globalThis.updateCommandScreenNumber?.(entry?.number, commandEntries.at(-1)?.number);
    elements["command-prev"].disabled = index <= 0;
    elements["command-next"].disabled = index < 0 || index >= commandEntries.length - 1;
    if (repaint) globalThis.renderCommandScreen?.(entry?.goal || "", entry?.effects || "", { animate, ready: !!entry });
  }

  function pageCommand(offset) {
    const index = commandEntries.findIndex((entry) => entry.number === selectedCommandNumber);
    if (index >= 0 && commandEntries[index + offset]) {
      displayCommand(commandEntries[index + offset], false);
      globalThis.pulseCommandScreen?.();
    }
  }

  elements["command-prev"].addEventListener("click", () => pageCommand(-1));
  elements["command-next"].addEventListener("click", () => pageCommand(1));

  window.addEventListener("message", ({ data }) => {
    if (vscode && data?.type === "targetReadHighlights" && Array.isArray(data.names)) {
      targetReadNames = new Set(data.names);
      updateTargetReadEyes();
      scheduleActivityFocus();
      return;
    }
    if (vscode && data?.type === "commandActivity" && Number.isInteger(data.revision) &&
        data.revision > commandActivityRevision && Array.isArray(data.entries)) {
      const previous = commandEntries.find((entry) => entry.number === selectedCommandNumber);
      const previousLatest = commandEntries.at(-1);
      const followingLatest = !previous || previous === previousLatest;
      const alreadyInitialized = commandActivityRevision >= 0;
      commandActivityRevision = data.revision;
      const badge = elements["command-turn-badge"];
      const done = data.goalStatus === "done";
      const clarification = data.goalStatus === "clarification";
      badge.hidden = !done && !clarification;
      badge.dataset.status = done ? "done" : clarification ? "clarification" : "";
      badge.title = done ? "Agent finished" : clarification ? "Waiting for your answer" : "";
      elements["command-turn-icon"].textContent = done ? "✓" : clarification ? "?" : "";
      elements["command-turn-text"].textContent = done ? "DONE" : "";
      const announcement = elements["command-turn-announcement"];
      if (announcement.textContent !== badge.title) announcement.textContent = badge.title;
      commandEntries = data.entries.slice(-100).filter((entry) => entry &&
        Number.isSafeInteger(entry.number) && entry.number > 0 &&
        typeof entry.goal === "string" && typeof entry.effects === "string");
      const entry = followingLatest ? commandEntries.at(-1) :
        commandEntries.find((item) => item.number === selectedCommandNumber) ?? commandEntries[0];
      const latest = commandEntries.at(-1);
      const changed = (before, after) => before?.number !== after?.number ||
        before?.goal !== after?.goal || before?.effects !== after?.effects;
      // Keep an older item in place when a new goal arrives; only its pager changes.
      displayCommand(entry, alreadyInitialized && followingLatest && !!entry, changed(previous, entry) || !alreadyInitialized);
      if (alreadyInitialized && latest && changed(previousLatest, latest)) globalThis.pulseCommandScreen?.();
      return;
    }
    if (vscode && data?.type === "pipelineProgress" && Number.isInteger(data.revision) && data.revision >= progressRevision && Array.isArray(data.targets)) {
      progressRevision = data.revision;
      targetProgress = new Map(data.targets.map((row) => [row.target, row]));
      const banner = elements["pipeline-progress-summary"];
      banner.textContent = data.message || "";
      banner.hidden = !data.message;
      drawTargetProgress();
      return;
    }
    if (vscode && data?.type === "pipelineRunStatus") {
      pipelineRun = data.run;
      updatePipelineRun();
      return;
    }
    if (vscode && data?.type === "replaceGraph") {
      if (Number.isInteger(data.viewRevision) && data.viewRevision <= viewRevision) return;
      const parsed = new DOMParser().parseFromString(data.svg, "image/svg+xml");
      if (parsed.documentElement.localName !== "svg") {
        setBusy(false);
        showStatus("Unable to display the refreshed graph.", true);
        return;
      }
      const names = selectedTargetNames();
      const inspected = nodes.get(state.inspected)?.name;
      const groupKey = groups.get(state.group)?.key;
      const zoomX = viewBox[2] / originalBox[2];
      const zoomY = viewBox[3] / originalBox[3];
      const centerX = (viewBox[0] + viewBox[2] / 2 - originalBox[0]) / originalBox[2];
      const centerY = (viewBox[1] + viewBox[3] / 2 - originalBox[1]) / originalBox[3];
      const replacement = document.importNode(parsed.documentElement, true);
      closeContextMenu();
      if (svg) {
        svg.replaceWith(replacement);
      } else {
        viewport.prepend(replacement);
      }
      svg = replacement;
      fullGraph = data.graph;
      fullGroups = new Map(fullGraph.groups.map((group) => [group.key, group]));
      graph = data.viewGraph;
      renderOptions = data.renderOptions;
      widthInfo = data.widthInfo;
      if (state.group !== "__ungrouped__") {
        state.group = graph.groups.find((group) => group.key === groupKey)?.id || "";
      }
      if (!fullGroups.has(state.inspectedGroup)) {
        state.inspectedGroup = null;
      }
      mountGraph();
      if (Number.isInteger(data.viewRevision)) viewRevision = data.viewRevision;
      if (data.preserveView) {
        const [x, y, w, h] = originalBox;
        setViewBox([x + w * (centerX - zoomX / 2), y + h * (centerY - zoomY / 2), w * zoomX, h * zoomY]);
      }
      restoreSelection(names, inspected);
      updateAnalysisNotice();
      showStatus("");
      setBusy(false);
      return;
    }
    if (vscode && data?.type === "filterError") {
      setBusy(false);
      showStatus(data.message || "Unable to update the graph.", true);
      updateHighlight();
    }
  });
  const runTimer = vscode ? setInterval(requestPipelineRun, 3000) : undefined;
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      vscode?.postMessage({ type: "graphViewVisible", viewRevision });
      requestPipelineRun();
      scheduleActivityFocus();
    } else cancelActivityTween();
  });
  window.addEventListener("beforeunload", () => {
    clearInterval(runTimer);
    cameraResizeObserver?.disconnect();
    cancelActivityTween();
    if (activityCheckFrame !== null) cancelAnimationFrame(activityCheckFrame);
    layoutWorker?.terminate();
  });
  requestPipelineRun();

  mountGraph();
  vscode?.postMessage({ type: "targetReadHighlightsReady", viewRevision });
  updateAnalysisNotice();
  const previous = savedState;
  if (previous) {
    state.inspectedGroup = fullGroups.has(previous.inspectedGroup) ? previous.inspectedGroup : null;
    state.search = typeof previous.search === "string" ? previous.search : "";
    state.group = previous.group === "__ungrouped__" ? "__ungrouped__"
      : previous.groupPath ? graph.groups.find((group) => groupPath(group.id) === previous.groupPath)?.id || ""
        : groups.has(previous.group) ? previous.group : "";
    elements["target-search"].value = state.search;
    elements["group-filter"].value = state.group;
  }
  const previousName = previous?.selectedName || nodes.get(previous?.selected)?.name;
  const selectedNames = Array.isArray(previous?.selectedNames) ? previous.selectedNames
    : previousName ? [previousName] : [];
  restoreSelection(selectedNames, previous?.inspectedName || previousName);
  setBusy(false);
})();
