import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Dna, Leaf, Rocket, ShieldCheck, Cpu, FlaskConical, Network, Route, Handshake, X, ArrowUpRight } from "lucide-react";
import taubePhilanthropiesAsset from "@/assets/taube-philanthropies.png.asset.json";
import sbsSolutionsLogo from "@/assets/sbs-solutions.png";
import renaissanceDevelopmentsAsset from "@/assets/renaissance-developments.png.asset.json";
import sfStartupLabsAsset from "@/assets/sf-startup-labs.png.asset.json";
import bilingersAsset from "@/assets/bilingers.png.asset.json";
import katowiceAsset from "@/assets/katowice-logo.png.asset.json";
import katowiceShaftAsset from "@/assets/katowice-shaft-logo.png.asset.json";
import volkswagenAsset from "@/assets/volkswagen-financial-services-white.png.asset.json";
import pillsburyLawAsset from "@/assets/pillsbury-law.svg.asset.json";
import venueStanford from "@/assets/venue-stanford.jpg";
import venueUcsf from "@/assets/venue-ucsf.jpg";
import venueBerkeley from "@/assets/venue-berkeley.jpg";
import venueChm from "@/assets/venue-computer-history-museum.jpg";
import summitStanfordGroupAsset from "@/assets/summit-2025-stanford-group.jpg.asset.json";
import summitStageAsset from "@/assets/summit-2025-stage.jpg.asset.json";
import summitPanelAsset from "@/assets/summit-2025-panel.jpg.asset.json";
import summitCertificatesAsset from "@/assets/summit-2025-certificates.png.asset.json";
import summitOpenAiAsset from "@/assets/summit-2025-openai-interview.jpg.asset.json";
import lukaszKaiserAsset from "@/assets/lukasz-kaiser.jpg.asset.json";
import michaelLepechAsset from "@/assets/michael-lepech.jpg.asset.json";
import marcinKulasekAsset from "@/assets/marcin-kulasek.png.asset.json";
import bobKleinAsset from "@/assets/bob-klein.png.asset.json";
import alexandreBayenAsset from "@/assets/alexandre-bayen.png.asset.json";
import martinKawalskiAsset from "@/assets/martin-kawalski.png.asset.json";
import michalNedoszytkoAsset from "@/assets/michal-nedoszytko.png.asset.json";
import joannaJaworekKorjakowskaAsset from "@/assets/joanna-jaworek-korjakowska.png.asset.json";
import michalMajerczakAsset from "@/assets/michal-majerczak.png.asset.json";
import nicoFaraAsset from "@/assets/nico-fara-v2.png.asset.json";
import sunilMaulikAsset from "@/assets/sunil-maulik.png.asset.json";
import martaGajowaAsset from "@/assets/marta-gajowa.png.asset.json";
import jacekChmielewskiAsset from "@/assets/jacek-chmielewski.png.asset.json";
import waldemarMiksaAsset from "@/assets/waldemar-miksa.png.asset.json";
import patrickConsortiAsset from "@/assets/patrick-consorti.png.asset.json";
import markChandlerAsset from "@/assets/mark-chandler.png.asset.json";
import michalJarosAsset from "@/assets/michal-jaros.png.asset.json";
import piotrMoncarzAsset from "@/assets/piotr-moncarz.png.asset.json";
import nuriCapanogluAsset from "@/assets/nuri-capanoglu.jpg.asset.json";
import renateFruchterAsset from "@/assets/renate-fruchter.png.asset.json";
import skipRossAsset from "@/assets/skip-ross.png.asset.json";
import jerzyOrkiszewskiAsset from "@/assets/jerzy-orkiszewski.png.asset.json";
import paulBryzekAsset from "@/assets/paul-bryzek.png.asset.json";
import estherWojcickiAsset from "@/assets/esther-wojcicki.png.asset.json";
import zuzannaStamirowskaAsset from "@/assets/zuzanna-stamirowska.png.asset.json";
import jeremySewellAsset from "@/assets/jeremy-sewell.png.asset.json";
import annaTimofiejczukAsset from "@/assets/anna-timofiejczuk.png.asset.json";
import michalHabdankKolaczkowskiAsset from "@/assets/michal-habdank-kolaczkowski.png.asset.json";
import agataBrajaAsset from "@/assets/agata-braja.png.asset.json";
import soodyTronsonAsset from "@/assets/soody-tronson.png.asset.json";
import hamidFarzanehAsset from "@/assets/hamid-farzaneh.png.asset.json";
import barryKatzAsset from "@/assets/barry-katz.png.asset.json";
import camilleCrittendenAsset from "@/assets/camille-crittenden.png.asset.json";
import darrenCookeAsset from "@/assets/darren-cooke.png.asset.json";
import christinaHarveyAsset from "@/assets/christina-harvey.png.asset.json";
import leahWalkerAsset from "@/assets/leah-walker.png.asset.json";
import dominikSchmidtAsset from "@/assets/dominik-schmidt.png.asset.json";
import dianneTaubeAsset from "@/assets/dianne-taube.png.asset.json";
import paulMarcaAsset from "@/assets/paul-marca.png.asset.json";
import mariaKaszynskaAsset from "@/assets/maria-kaszynska.png.asset.json";
import dariuszRosatiAsset from "@/assets/dariusz-rosati.png.asset.json";
import tadeuszUhlAsset from "@/assets/tadeusz-uhl.png.asset.json";
import pawelMorkiszAsset from "@/assets/pawel-morkisz.png.asset.json";
import shanaPennAsset from "@/assets/shana-penn.png.asset.json";
import julieMaigretShapiroAsset from "@/assets/julie-maigret-shapiro.png.asset.json";
import artChmielewskiAsset from "@/assets/art-chmielewski.png.asset.json";
import alojzyNowakAsset from "@/assets/alojzy-nowak.png.asset.json";
import wojciechBalczunAsset from "@/assets/wojciech-balczun.png.asset.json";
import zbpAsset from "@/assets/zbp.png.asset.json";
import parpPfrAsset from "@/assets/parp-pfr-white.png.asset.json";
import paihAsset from "@/assets/paih-full.png.asset.json";
import ministryAsset from "@/assets/ministry-economic-development.svg.asset.json";
import ministerScienceAsset from "@/assets/minister-science-education.png.asset.json";
import ncbrAsset from "@/assets/ncbr-logo-white.png.asset.json";
import panAsset from "@/assets/pan-logo-white.png.asset.json";
import lukasiewiczAsset from "@/assets/lukasiewicz-logo-white.png.asset.json";
import ministerForeignAsset from "@/assets/minister-foreign-affairs-white.png.asset.json";
import ministerDigitalAsset from "@/assets/minister-digital-affairs.png.asset.json";
import honoraryConsulateAsset from "@/assets/honorary-consulate-poland-san-francisco.png.asset.json";
import gumAsset from "@/assets/gum-logo-white.png.asset.json";
import ministryEnergyAsset from "@/assets/ministry-energy-white.png.asset.json";
import robertGreyAsset from "@/assets/robert-grey.jpg.asset.json";
import michalAdamkiewiczAsset from "@/assets/michal-adamkiewicz.png.asset.json";
import lamiaYouseffAsset from "@/assets/lamia-youseff.png.asset.json";
import agataMroczkowskaAsset from "@/assets/agata-mroczkowska-portrait.png.asset.json";
import sinaFarzanehAsset from "@/assets/sina-farzaneh.png.asset.json";
import gaiaMontelaticiAsset from "@/assets/gaia-montelatici.png.asset.json";
import whitneyHischierAsset from "@/assets/whitney-hischier.png.asset.json";
import matthewRappaportAsset from "@/assets/matthew-rappaport.png.asset.json";
import billBurnettAsset from "@/assets/bill-burnett.png.asset.json";
import dioneRossiterAsset from "@/assets/dione-rossiter.png.asset.json";
import alexMocarskiAsset from "@/assets/alex-mocarski.png.asset.json";
import tomaszZawistowskiAsset from "@/assets/tomasz-zawistowski.png.asset.json";
import johnRicciAsset from "@/assets/john-ricci.png.asset.json";
import cyrylKozaczewskiAsset from "@/assets/cyryl-kozaczewski-portrait.png.asset.json";
import bogdanKlichAsset from "@/assets/bogdan-klich.jpg.asset.json";








const summitStanfordGroup = summitStanfordGroupAsset.url;
const summitStage = summitStageAsset.url;
const summitPanel = summitPanelAsset.url;
const summitCertificates = summitCertificatesAsset.url;
const summitOpenAi = summitOpenAiAsset.url;
const lukaszKaiser = lukaszKaiserAsset.url;
const michaelLepech = michaelLepechAsset.url;
const markChandler = markChandlerAsset.url;
const michalJaros = michalJarosAsset.url;
const piotrMoncarz = piotrMoncarzAsset.url;
const nuriCapanoglu = nuriCapanogluAsset.url;
const renateFruchter = renateFruchterAsset.url;
const skipRoss = skipRossAsset.url;
const jerzyOrkiszewski = jerzyOrkiszewskiAsset.url;
const paulBryzek = paulBryzekAsset.url;
const estherWojcicki = estherWojcickiAsset.url;
const zuzannaStamirowska = zuzannaStamirowskaAsset.url;
const jeremySewell = jeremySewellAsset.url;
const annaTimofiejczuk = annaTimofiejczukAsset.url;
const michalHabdankKolaczkowski = michalHabdankKolaczkowskiAsset.url;
const agataBraja = agataBrajaAsset.url;
const soodyTronson = soodyTronsonAsset.url;
const hamidFarzaneh = hamidFarzanehAsset.url;
const barryKatz = barryKatzAsset.url;
const camilleCrittenden = camilleCrittendenAsset.url;
const alexandreBayen = alexandreBayenAsset.url;
const martinKawalski = martinKawalskiAsset.url;
const michalNedoszytko = michalNedoszytkoAsset.url;
const joannaJaworekKorjakowska = joannaJaworekKorjakowskaAsset.url;
const michalMajerczak = michalMajerczakAsset.url;
const nicoFara = nicoFaraAsset.url;
const sunilMaulik = sunilMaulikAsset.url;
const martaGajowa = martaGajowaAsset.url;
const jacekChmielewski = jacekChmielewskiAsset.url;
const waldemarMiksa = waldemarMiksaAsset.url;
const patrickConsorti = patrickConsortiAsset.url;
const darrenCooke = darrenCookeAsset.url;
const christinaHarvey = christinaHarveyAsset.url;
const leahWalker = leahWalkerAsset.url;
const dominikSchmidt = dominikSchmidtAsset.url;
const dianneTaube = dianneTaubeAsset.url;
const paulMarca = paulMarcaAsset.url;
const mariaKaszynska = mariaKaszynskaAsset.url;
const dariuszRosati = dariuszRosatiAsset.url;
const shanaPenn = shanaPennAsset.url;
const julieMaigretShapiro = julieMaigretShapiroAsset.url;
const alojzyNowak = alojzyNowakAsset.url;
const wojciechBalczun = wojciechBalczunAsset.url;
const robertGrey = robertGreyAsset.url;
const michalAdamkiewicz = michalAdamkiewiczAsset.url;
const lamiaYouseff = lamiaYouseffAsset.url;
const agataMroczkowska = agataMroczkowskaAsset.url;






export const Section = ({
  id,
  eyebrow,
  title,
  children,
  className = "",
}: {
  id?: string;
  eyebrow?: string;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <section id={id} className={`px-10 md:px-16 py-20 md:py-28 ${className}`}>
    <div className="max-w-none">

      {eyebrow && (
        <p className="text-white/50 text-[11px] font-light tracking-[0.3em] uppercase mb-4">
          {eyebrow}
        </p>
      )}
      {title && (
        <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-white mb-10 md:mb-14">
          {title}
        </h2>
      )}
      {children}
    </div>
  </section>
);

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div
    className={`rounded-none border border-white/10 bg-white/[0.04] backdrop-blur-sm p-6 md:p-8 ${className}`}
  >
    {children}
  </div>
);

/* Animated number that counts up when scrolled into view */
const CountUp = ({ value }: { value: string }) => {
  const target = parseInt(value.replace(/\D/g, ""), 10) || 0;
  const suffix = value.replace(/[0-9]/g, "");
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !started.current) {
          started.current = true;
          const duration = 1200;
          const start = performance.now();
          const tick = (now: number) => {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            setDisplay(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target]);

  return (
    <div
      ref={ref}
      className="font-display text-4xl md:text-5xl font-bold text-white tabular-nums"
    >
      {display}
      {suffix}
    </div>
  );
};

/* 2. What is TOP1000 */
export const AboutSection = () => (
  <section id="about" className="navy-band-flush px-10 md:px-16 pt-0 md:pt-0 pb-24 md:pb-28">
    <p className="text-white/70 text-base md:text-lg font-extralight leading-snug md:max-w-[75%]">
      <span className="text-white font-semibold">Top 1000 Innovators of Poland in Silicon Valley</span>{" "}
      brings together Poland's leading researchers, innovators, entrepreneurs, and industry
      leaders to accelerate commercialization through direct engagement with the Silicon Valley
      innovation ecosystem.
    </p>
  </section>
);


/* 3. Focus Areas */
const focusAreas = [
  {
    title: "Biomed & Life Sciences",
    icon: Dna,
    body: "Therapeutics, diagnostics, medical devices, and translational research moving from lab to market.",
  },
  {
    title: "Energy & Sustainability",
    icon: Leaf,
    body: "Clean energy, storage, materials, and climate technologies with global deployment potential.",
  },
  {
    title: "Space & Aviation",
    icon: Rocket,
    body: "Satellite systems, propulsion, sensing, and aerospace engineering built for commercial scale.",
  },
  {
    title: "Dual-Use Technologies",
    icon: ShieldCheck,
    body: "Innovation serving both civilian and defense markets, from resilience to advanced security.",
  },
];

export const FocusAreasSection = () => (
  <Section id="focus" eyebrow="Focus Areas" title="Four Verticals, One Ecosystem">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {focusAreas.map((f) => (
        <Card key={f.title} className="rounded-none transition-colors hover:bg-white/[0.07]">
          <f.icon className="h-9 w-9 md:h-10 md:w-10 text-summit-accent" strokeWidth={1.25} />
          <h3 className="font-display text-xl md:text-2xl font-semibold text-white mt-5">{f.title}</h3>
          <p className="text-white/70 text-base md:text-lg font-extralight leading-relaxed mt-3">{f.body}</p>
        </Card>
      ))}
    </div>
    <Card className="mt-6 border-[#C70828]/40 bg-[#C70828]/10">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <Cpu className="h-9 w-9 md:h-10 md:w-10 text-summit-accent shrink-0" strokeWidth={1.25} />
        <h3 className="font-display text-xl md:text-2xl font-semibold text-white mt-0 md:mt-0">AI Across Every Sector</h3>
      </div>
      <p className="text-white/70 text-base md:text-lg font-extralight leading-relaxed mt-3">
        AI is integrated across all four focus areas rather than presented as a separate track.
      </p>
    </Card>
  </Section>
);

/* 4. Featured Voices */
const speakers = [
  {
    id: "lukasz-kaiser",
    name: "Łukasz Kaiser",
    role: "Member of Technical Staff, OpenAI | Co-creator of TensorFlow",
    image: lukaszKaiser,
    imageClass: "object-center scale-110",
    bio: [
      "Łukasz Kaiser is a leading AI researcher whose work spans machine learning, neural networks, and natural language processing. As part of the Google Brain team, he co-created TensorFlow and contributed to major advances in neural networks for language, including machine translation and summarization.",
      "Before moving into machine learning, he was a tenured researcher in Paris working on logic, automata theory, program synthesis, and game theory. Today, he is a Member of Technical Staff at OpenAI, working at the frontier of artificial intelligence.",
    ],
  },
  {
    id: "esther-wojcicki",
    name: "Esther Wojcicki",
    role: "Educator, Author & Pioneer in Student-Centered Learning",
    image: estherWojcicki,
    imageClass: "object-center",
    bio: [
      "Esther Wojcicki is an internationally recognized educator, journalist, and pioneer in student-centered learning. She founded the journalism program at Palo Alto High School, which grew into one of the largest scholastic journalism programs in the United States, and was named California Teacher of the Year. Her approach to education emphasizes trust, independence, critical thinking, collaboration, and empowering students to take ownership of their learning.",
      "Esther is the founder of the Moonshots in Education movement and author of How to Raise Successful People and Moonshots in Education. Her work explores how education must evolve alongside technology and how schools can prepare young people to think independently, navigate information, solve problems, and thrive in a rapidly changing world. She has also held leadership and advisory roles across education, media, and technology organizations, including Creative Commons.",
    ],
  },
  {
    id: "zuzanna-stamirowska",
    name: "Zuzanna Stamirowska",
    role: "Co-Founder & CEO, Pathway | AI Researcher & Entrepreneur",
    image: zuzannaStamirowska,
    imageClass: "object-center",
    bio: [
      "Zuzanna Stamirowska is the co-founder and CEO of Pathway, an AI company developing a new generation of post-transformer models designed to continuously learn, reason, and adapt. Under her leadership, Pathway is developing its Dragon Hatchling (BDH) architecture, an alternative to traditional transformer-based AI focused on intrinsic memory and continuous learning. The company has raised $30 million in seed funding and reached a $500 million valuation.",
      "An École Polytechnique graduate with a PhD in Complex Systems, Zuzanna previously developed state-of-the-art models for forecasting the evolution of complex networks, with her research published in the Proceedings of the National Academy of Sciences. Her academic work spans complex systems and game theory on graphs, and she has also studied at Sciences Po and the Stockholm School of Economics. She was featured by Le Point among “100 geniuses” whose innovations could change the world.",
    ],
  },
  {
    id: "alojzy-nowak",
    name: "Alojzy Z. Nowak",
    role: "Rector, University of Warsaw | Economist & Academic Leader",
    image: alojzyNowak,
    imageClass: "object-center",
    bio: [
      "Prof. Alojzy Z. Nowak is the Rector of the University of Warsaw and an economist with extensive experience in academic leadership, international economics, and university governance.",
      "He previously served as Vice-Rector for Research and Cooperation and Dean of the Faculty of Management. Throughout his career, he has lectured at universities across Europe, the United States, and Asia, promoting international academic collaboration and research.",
    ],
  },
  {
    id: "barry-katz",
    name: "Barry Katz",
    role: "Design Historian, Author & IDEO Fellow | Former Stanford Professor",
    image: barryKatz,
    imageClass: "object-center",
    bio: [
      "Barry Katz is a leading scholar and practitioner of design and innovation whose career spans more than four decades in the Silicon Valley ecosystem. He spent 40 years in Stanford University's Design Group and more than 20 years as a Fellow at IDEO, working at the intersection of design, technology, and business innovation.",
      "He is the author of eight books, including Make It New: The History of Silicon Valley Design, and co-author with Tim Brown of Change by Design. His work explores the evolution of design thinking and the role of design as a strategy for innovation. Katz has advised companies, governments, and academic institutions around the world.",
      "He is also Emeritus Professor of Industrial and Interaction Design at California College of the Arts and has taught and lectured internationally on design, innovation, and the history of Silicon Valley.",
    ],
  },
  {
    id: "wojciech-balczun",
    name: "Wojciech Balczun",
    role: "Minister of State Assets, Republic of Poland | Business Executive & Rock Musician",
    image: wojciechBalczun,
    imageClass: "object-[42%_center]",
    bio: [
      "Wojciech Balczun is Poland’s Minister of State Assets, appointed in July 2025. An experienced executive and business leader, he previously served as President of the Industrial Development Agency (ARP), CEO of PKP Cargo, and CEO of Ukrainian Railways (Ukrzaliznytsia). His career spans corporate restructuring, infrastructure, international management, and public-sector leadership.",
      "Beyond his executive career, he is also a rock guitarist and founder of the band Chemia, with which he has released several studio albums.",
    ],
  },
  {
    id: "marcin-kulasek",
    name: "Marcin Kulasek",
    role: "Minister of Science and Higher Education, Republic of Poland",
    image: marcinKulasekAsset.url,
    imageClass: "object-top",
    bio: [
      "Marcin Kulasek has served as Poland’s Minister of Science and Higher Education since January 2025. A Member of the Polish Parliament (Sejm) since 2019, representing the Olsztyn constituency, he is responsible for overseeing Poland’s science and higher education policies, including research, academic development, and international cooperation. He has also served as Secretary General of the New Left party since 2021.",
    ],
  },
  {
    id: "michael-lepech",
    name: "Michael Lepech",
    role: "Professor, Stanford University | Acting Director, Stanford Technology Ventures Program",

    image: michaelLepech,
    imageClass: "object-top",
    bio: [
      "Michael Lepech is the C. L. Peck, Class of 1906 Professor of Civil and Environmental Engineering at Stanford University and a Senior Fellow at the Stanford Woods Institute for the Environment. His research focuses on sustainable infrastructure, smart cities, advanced materials, and digital technologies for designing more resilient and environmentally sustainable built environments.",
      "Beyond his research, Michael works extensively at the intersection of engineering, entrepreneurship, and technology commercialization. He serves as Acting Director of the Stanford Technology Ventures Program and leads several Stanford initiatives focused on sustainable development, project leadership, entrepreneurship, product management, and bringing emerging technologies from ideas to market.",
    ],
  },
  {
    id: "piotr-moncarz",
    name: "Piotr D. Moncarz",
    role: "President & CEO, PolSV | Stanford University | Member, U.S. National Academy of Engineering",
    image: piotrMoncarz,
    imageClass: "object-center",
    bio: [
      "Piotr D. Moncarz is a Silicon Valley engineer, entrepreneur, and academic who has spent more than five decades at the intersection of science, technology, and industry. He is an Adjunct Professor at Stanford University, a member of the U.S. National Academy of Engineering, and President & CEO of the Poland in Silicon Valley Center for Science, Innovation, and Entrepreneurship (PolSV).",
      "For more than 30 years, Piotr has worked to strengthen connections between Poland and Silicon Valley, creating opportunities for Polish scientists, entrepreneurs, and technology leaders to engage with the region’s academic, business, and investment ecosystem. He is also a co-founder and Chairman of the U.S.-Polish Trade Council and has held senior leadership roles in engineering and technology ventures, including Exponent and XGS Energy.",
    ],
  },
  {
    id: "mark-chandler",
    name: "Mark Chandler",
    role: "Director, San Francisco Mayor’s Office of Global Engagement",
    image: markChandler,
    imageClass: "object-[center_70%]",
    bio: [
      "Mark Chandler is Director of the San Francisco Mayor’s Office of Global Engagement, where he leads the city’s international trade, investment, and economic diplomacy efforts. With more than 33 years in San Francisco city government and service under eight mayors, he oversees initiatives spanning technology and innovation exchange, international aviation, smart cities, trade and investment promotion, and diplomatic relations.",
      "Mark has participated in more than 30 international missions across Asia, Europe, North America, and the Middle East. He holds a BA in Economics from UC Davis and an MBA in International Marketing from UC Berkeley’s Haas School of Business.",
    ],
  },
  {
    id: "michal-jaros",
    name: "Michał Jaros",
    role: "Secretary of State, Ministry of Economic Development and Technology | Member of the Polish Parliament | Economist",
    image: michalJaros,
    bio: [
      "Michał Jaros is a Polish politician and economist serving as Secretary of State at the Ministry of Economic Development and Technology since October 2024. He has been a Member of the Sejm, Poland's lower house of parliament, since 2007, representing the Wrocław constituency.",
      "Throughout his parliamentary career, he has worked on economic policy, public finance, and regional development. He serves on the Public Finance Committee and has chaired the Lower Silesian Parliamentary Group. He previously served on the Wrocław City Council and has led the Civic Platform party organization in Lower Silesia since 2021. He graduated from the Wrocław University of Economics in 2006.",
    ],
  },
  {
    id: "nuri-capanoglu",
    name: "Nuri Capanoglu",
    role: "Product Manager, Muon Space | Stanford National Security Innovation Scholar",
    image: nuriCapanoglu,
    imageClass: "object-top",
    bio: [
      "Nuri Capanoglu is a product leader working at the intersection of space technology, energy, and national security. He is a Product Manager at Muon Space, where he works on satellite systems and missions designed to better understand and protect the planet. He previously served as a Space Strategy Fellow at Stanford’s Hoover Institution and as a National Security Innovation Scholar at the Stanford Gordian Knot Center.",
      "At the request of the White House National Security Council, Nuri and his Stanford team developed and presented policy recommendations on nuclear energy solutions to meet growing U.S. energy demand, including from AI data centers. He holds an MS in Management Science and Engineering from Stanford and dual bachelor’s degrees in Civil Engineering and Business Administration from UC Berkeley.",
    ],
  },
  {
    id: "renate-fruchter",
    name: "Renate Fruchter",
    role: "Founding Director, Project Based Learning Lab | Stanford University",
    image: renateFruchter,
    imageClass: "object-center",
    bio: [
      "Renate Fruchter is the founding director of Stanford University’s Project Based Learning Laboratory (PBL Lab) and a lecturer in Civil and Environmental Engineering. Her work explores how technology can enable collaboration, learning, and innovation across disciplines and geographically distributed teams, with a particular focus on the relationship between technology, people, place, and process.",
      "For more than three decades, she has pioneered new approaches to global teamwork and project-based learning at Stanford. Her research spans collaboration technologies, virtual and interactive workspaces, knowledge sharing, and team dynamics, with recent work exploring the use of AI, virtual reality, big data, and parametric modeling to enhance creativity, engagement, and sustainable building performance.",
    ],
  },
  {
    id: "skip-ross",
    name: "Skip Ross",
    role: "Founder, Exponent | Engineering & Failure Analysis Pioneer",
    image: skipRoss,
    imageClass: "object-center",
    bio: [
      "Skip Ross is the founder of Exponent, originally established as Failure Analysis Associates, and a pioneer in engineering failure analysis and accident investigation. An aeronautical engineer by training, he has led investigations and research spanning aviation, heavy equipment, structural and mechanical systems, fracture mechanics, vibration, impact, and product design.",
      "Before founding the firm, Skip worked in the aerospace industry and served as an engineering program manager at Stanford Research Institute. He later served as a Consulting Professor in Stanford University’s School of Engineering, where he taught graduate-level failure analysis, and as a member of the School of Engineering Advisory Board. He holds a Ph.D. and M.Sc. in Aeronautical Engineering from Stanford University and has published more than 50 technical papers.",
    ],
  },
  {
    id: "jerzy-orkiszewski",
    name: "Jerzy Orkiszewski",
    role: "Chairman of the Board, PolSV | President, U.S.-Polish Trade Council | Former VP of Software & Electrical Engineering, Cutera",
    image: jerzyOrkiszewski,
    imageClass: "object-center",
    bio: [
      "Jerzy Orkiszewski is a Silicon Valley technology executive and engineering leader with more than three decades of experience in medical technology, software, and electrical engineering. He is Chairman of the Board of Directors of the Poland in Silicon Valley Center for Science, Innovation, and Entrepreneurship (PolSV) and President of the U.S.-Polish Trade Council.",
      "Jerzy spent more than 20 years at Cutera, a medical aesthetics technology company, where he held senior engineering leadership positions, including Vice President of Software & Electrical Engineering. His earlier career includes leadership roles at Ellex Medical and Coherent Medical Group. A graduate of Warsaw University of Technology, he has long been involved in strengthening business and technology connections between Poland and the United States.",
    ],
  },
  {
    id: "paul-bryzek",
    name: "Paul Bryzek",
    role: "Founder & CEO, CarbonSustain",
    image: paulBryzek,
    imageClass: "object-center",
    bio: [
      "Paul Bryzek is a technology leader, software engineer, and entrepreneur with more than 18 years of experience building enterprise technology across fintech, distributed systems, digital assets, and Web3. He is a Senior Software Engineer at Ripple, where he works on financial crimes engineering and real-time compliance infrastructure for global payment systems.",
      "Paul is also the Founder and CEO of CarbonSustain, a climate technology company developing AI- and blockchain-powered solutions for carbon accounting, emissions reporting, and sustainability compliance. His work bridges technology, entrepreneurship, and climate innovation, with a focus on making environmental data more transparent, actionable, and verifiable. He holds an MBA from the UC Berkeley Haas School of Business and has been active in Berkeley’s entrepreneurship and innovation ecosystem.",
    ],
  },
  {
    id: "jeremy-sewell",
    name: "Jeremy Sewell",
    role: "CTO, Sagely Health | Health Technology & AI Leader",
    image: jeremySewell,
    imageClass: "object-center",
    bio: [
      "Jeremy Sewell is a technology leader and entrepreneur working at the intersection of healthcare, software, and artificial intelligence. As CTO of Sagely Health, he helps build technology designed to give cancer patients clearer access to treatment information, emerging therapies, and clinical trials. His work focuses on combining human expertise with AI to help patients navigate an increasingly complex and rapidly evolving oncology landscape.",
      "Based in Palo Alto, Jeremy brings experience spanning technology strategy, product development, digital health, and communications. He recently moderated a panel at UCSF during the U.S.-Poland Science & Technology Symposium on how medicine, technology, and data can improve outcomes for patients with acute myeloid leukemia, reflecting his broader interest in using technology and cross-disciplinary collaboration to advance cancer care.",
    ],
  },
  {
    id: "anna-timofiejczuk",
    name: "Anna Timofiejczuk",
    role: "Professor, Silesian University of Technology | Academic Programs Coordinator, PolSV",
    image: annaTimofiejczuk,
    imageClass: "object-center",
    bio: [
      "Anna Timofiejczuk is a professor at the Silesian University of Technology whose work spans mechanical engineering, technical diagnostics, artificial intelligence, and Industry 4.0. She previously served for eight years as Dean of the university’s Faculty of Mechanical Engineering and as Deputy Director of its Industry 4.0 Center, combining academic leadership with a strong focus on the transformation of engineering education and industry.",
      "She currently serves as Academic Programs Coordinator at PolSV, helping build connections between Polish academia and the Silicon Valley innovation ecosystem. Her international experience includes research and academic programs in the United States, Germany, France, and other European institutions, as well as collaborations spanning advanced manufacturing, AI, engineering, and technology transfer.",
    ],
  },
  {
    id: "michal-habdank-kolaczkowski",
    name: "Michał Habdank-Kołaczkowski",
    role: "Go-to-Market, Brand & Strategic Communications Expert | Silicon Valley",
    image: michalHabdankKolaczkowski,
    imageClass: "object-center",
    bio: [
      "Michał Habdank-Kołaczkowski is a Silicon Valley go-to-market, brand, and strategic communications expert who helps technology companies move from early positioning through growth and market expansion. He built brand, marketing, and communications functions at companies including Waze and BeeHero and has advised startups on positioning, messaging, fundraising narratives, and go-to-market strategy. His particular strength is translating complex technologies into clear, differentiated market propositions, including for companies navigating U.S. market entry and commercialization.",
      "Through Rallycall, Michał has also contributed to some of San Francisco’s most distinctive technology, civic, and cultural initiatives. He helped architect the San Francisco Mayor’s Office Startup-in-Residence Program, produced multiple TEDx events, helped reopen The Grand Theater as the home of Gray Area, hosted the city’s first Urban Prototyping Festival, and supported the reactivation of Pier 17 as the home of Swissnex. His work sits at the intersection of technology, entrepreneurship, communications, and ecosystem building.",
    ],
  },
  {
    id: "agata-braja",
    name: "Agata Braja",
    role: "Adjunct Lecturer, Stanford University | Program Director, PolSV",
    image: agataBraja,
    imageClass: "object-center",
    bio: [
      "Agata Braja is a product design and innovation leader with more than 15 years of international experience spanning technology, digital products, entrepreneurship, and human-centered design. At Stanford, she serves as an Adjunct Lecturer at the d.school and collaborates with Stanford Graduate School of Business on redesigning the Data & Decisions curriculum for the age of AI, exploring how emerging tools can enhance data science education while strengthening analytical thinking, human judgment, and decision-making.",
      "As Program Director at PolSV, Agata develops programs connecting Polish researchers, entrepreneurs, and technology leaders with the Silicon Valley ecosystem. She also designs and develops digital products for education and student engagement, with tools used at Stanford and the University of Michigan, and is a guest lecturer at the University of Mannheim. A graduate of the Stanford GSB MSx program, she has worked with and mentored more than 250 startups and innovators and brings a design-driven approach to education, technology commercialization, and entrepreneurship.",
    ],
  },
  {
    id: "soody-tronson",
    name: "Soody Tronson",
    role: "Founder & Managing Attorney, STLG Law Firm | IP & Technology Law",
    image: soodyTronson,
    imageClass: "object-center",
    bio: [
      "Soody Tronson has over 25 years of experience at the intersection of law, technology, and business, advising startups, established companies, universities, investors, and government entities on intellectual property, technology transactions, corporate governance, and regulatory matters. With both legal and technical expertise, she helps organizations protect and leverage intellectual property while translating innovation into commercial opportunities.",
      "A scientist and engineer by training, Soody holds an M.S. and J.D. and is licensed to practice in California, the District of Columbia, and before the U.S. Patent and Trademark Office. Her experience spans medical devices, pharmaceuticals, semiconductors, energy, manufacturing, technology, and software, alongside mentoring and teaching entrepreneurs on IP, licensing, and market entry.",
    ],
  },
  {
    id: "hamid-farzaneh",
    name: "Hamid Farzaneh",
    role: "Serial Entrepreneur | Market Entry & Growth | EVP, PolSV",
    image: hamidFarzaneh,
    imageClass: "object-center",
    bio: [
      "Hamid Farzaneh is a serial entrepreneur who has built and scaled companies across Silicon Valley, Europe, and Asia. His experience spans the automotive, semiconductor, deep tech, and energy management sectors, with a focus on market entry, commercialization, and growth.",
      "As Executive Vice President of PolSV, he works with entrepreneurs and technology companies to develop market strategies, build strategic partnerships, and connect innovation with commercial opportunities in the Silicon Valley ecosystem.",
    ],
  },
  {
    id: "camille-crittenden",
    name: "Camille Crittenden",
    role: "Executive Director, CITRIS and the Banatao Institute | University of California, Berkeley",
    image: camilleCrittenden,
    imageClass: "object-center",
    bio: [
      "Camille Crittenden is Executive Director of CITRIS and the Banatao Institute and Director of the CITRIS Tech Policy Initiative. She also serves on the University of California AI Council, helping develop policies and training for responsible AI implementation across the UC system.",
      "For more than two decades, she has worked at the intersection of technology, higher education, public policy, and social impact. Her work focuses on responsible AI, digital equity, emerging technology policy, and expanding opportunities for women and underrepresented groups in technical fields. She has led programs and partnerships spanning sustainable infrastructure, health, robotics and AI, civic technology, and the future of work.",
    ],
  },
  {
    id: "alexandre-bayen",
    name: "Alexandre M. Bayen",
    role: "Director, CITRIS and the Banatao Institute | Associate Provost, Berkeley Space Center | Professor, UC Berkeley",
    image: alexandreBayen,
    imageClass: "object-center",
    bio: [
      "Alexandre M. Bayen is Director of CITRIS and the Banatao Institute, Associate Provost for the Berkeley Space Center, and Professor of Electrical Engineering and Computer Sciences and Civil and Environmental Engineering at the University of California, Berkeley. His research focuses on artificial intelligence, control systems, and optimization, with applications in transportation, aerospace, and intelligent infrastructure.",
      "A graduate of École Polytechnique and Stanford University, where he earned his PhD in Aeronautics and Astronautics, Bayen has authored over 300 peer-reviewed publications and co-founded SafelyYou, an AI-powered fall detection company. He previously directed UC Berkeley’s Institute of Transportation Studies and has collaborated with organizations including NASA, Google, and Uber. An IEEE Fellow and recipient of the Presidential Early Career Award for Scientists and Engineers, he advances interdisciplinary research and partnerships connecting academia, industry, and emerging technologies.",
    ],
  },
  {
    id: "darren-cooke",
    name: "Darren Cooke",
    role: "Chief Innovation & Entrepreneurship Officer | University of California, Berkeley",
    image: darrenCooke,
    imageClass: "object-center",
    bio: [
      "Darren Cooke is Chief Innovation & Entrepreneurship Officer at UC Berkeley, Executive Director of the Life Sciences Entrepreneurship Center, and Chair of the University of California President’s Entrepreneurship Network Council. He also teaches entrepreneurship at Berkeley Haas and previously chaired the Bio Track at Berkeley SkyDeck.",
      "His career spans entrepreneurship, life sciences, technology commercialization, engineering, and intellectual property. He has taught entrepreneurship through the NIH and NSF I-Corps programs, worked as a life sciences attorney at Bio-Rad Laboratories and Covington & Burling, and began his career as a mechanical engineer developing cochlear implants at UCSF.",
    ],
  },
  {
    id: "christina-harvey",
    name: "Christina Harvey",
    role: "Assistant Professor of Mechanical and Aerospace Engineering | University of California, Davis",
    image: christinaHarvey,
    imageClass: "object-center",
    bio: [
      "Christina Harvey is an Assistant Professor at UC Davis, where she leads the Biologically-Informed Research and Design (BIRD) Lab and co-directs the Center for Animal Locomotion and Innovation. Her research combines engineering, biology, and veterinary medicine to understand how animals fly and translate those insights into new approaches to aircraft design and avian rehabilitation.",
      "Her work focuses on biological flight and how animals adapt their shape and movement in the air, with applications to more maneuverable and adaptable aerial vehicles. She is a recipient of the NSF CAREER Award, a Packard Fellow, and an Amelia Earhart Fellow.",
    ],
  },
  {
    id: "leah-walker",
    name: "Leah Walker",
    role: "Director of Research and Strategic Initiatives | Berkeley Air and Space Center",
    image: leahWalker,
    imageClass: "object-center",
    bio: [
      "Leah Walker is Director of Research and Strategic Initiatives at the Berkeley Air and Space Center, where she also serves as Air and Space Track Chair. Her work focuses on the intersection of emerging technology, national security, and defense innovation.",
      "Her background spans national security policy, nuclear policy, complex systems failure, defense innovation, and industrial policy. Before joining the Berkeley Air and Space Center, she spent three and a half years as Executive Director of the Berkeley Risk and Security Lab, leading work on emerging technologies and their implications for national security.",
    ],
  },
  {
    id: "dominik-j-schmidt",
    name: "Dominik J. Schmidt",
    role: "CEO, Translarity | Former CTO, Intel Foundry | Semiconductor Entrepreneur",
    image: dominikSchmidt,
    imageClass: "object-center",
    bio: [
      "Dr. Dominik J. Schmidt is CEO of Translarity and a technology executive, entrepreneur, and investor with decades of experience in semiconductors and advanced engineering. He previously served as Chief Technology Officer of Intel's Foundry business and co-founded two semiconductor startups acquired by Intel and Agilent.",
      "Affiliated with QVT Financial, he has led technology investments in Silicon Valley. He holds more than 90 patents, has authored over 70 technical papers, and earned a Ph.D. in Electrical Engineering from Stanford University.",
    ],
  },
  {
    id: "dianne-taube",
    name: "Dianne Taube",
    role: "Honorary Consul of Poland, San Francisco Bay Area | Chair & CEO, Taube Philanthropies",
    image: dianneTaube,
    imageClass: "object-center",
    bio: [
      "Dianne Taube is the Honorary Consul of the Republic of Poland for the San Francisco Bay Area and Chair and CEO of Taube Philanthropies. Appointed Honorary Consul in August 2026, she works to strengthen diplomatic, economic, cultural, and educational ties between Poland and the United States.",
      "She also serves as CEO of Taube Investments, overseeing its real estate and investment portfolio. Through Taube Philanthropies, she supports initiatives in education, medical innovation, cultural heritage, and civic engagement, continuing her family's longstanding commitment to Polish-American collaboration.",
    ],
  },
  {
    id: "paul-marca",
    name: "Paul Marca",
    role: "Former Associate Vice Provost, Stanford University | Education & Innovation Strategist",
    image: paulMarca,
    imageClass: "object-[22%_center]",
    bio: [
      "Paul Marca is an education strategist, advisor, and former Associate Vice Provost at Stanford University, where he led initiatives expanding the university's global reach through executive education and international partnerships. With over 30 years of experience in education, innovation, and organizational leadership, he has developed programs connecting academic expertise with industry needs across Europe, Asia, and the Middle East.",
      "He currently advises organizations on education strategy, leadership development, and innovation through Parallax Global Advisors and serves as Co-Director of the Luminarian Fellowship. He has also been a longtime contributor to Poland's TOP 500 Innovators program, helping connect Polish researchers and entrepreneurs with the Stanford innovation ecosystem.",
    ],
  },
  {
    id: "maria-kaszynska",
    name: "Maria Kaszyńska",
    role: "Chairwoman, Polish Association of Construction Engineers and Technicians (PZITB) | Professor, West Pomeranian University of Technology | Civil Engineering Expert",
    image: mariaKaszynska,
    imageClass: "object-center",
    bio: [
      "Prof. Maria Kaszyńska is a civil engineer, researcher, and academic leader specializing in concrete technology, reinforced concrete structures, and construction materials engineering. She serves as Chairwoman of the Polish Association of Construction Engineers and Technicians (PZITB) and heads the Department of Reinforced Concrete Structures and Concrete Technology at the West Pomeranian University of Technology in Szczecin, where she served as Dean of the Faculty of Civil Engineering and Architecture from 2012 to 2020.",
      "She chairs the Construction Materials Engineering Section of the Polish Academy of Sciences' Committee on Civil and Hydraulic Engineering and has led the organizing committee of the International Conference on Structural Failures since 1994.",
      "Her contributions to engineering, science, and education have earned her numerous distinctions, including the Knight's Cross of the Order of Polonia Restituta and the Sapientia et Veritas Silver Medal.",
    ],
  },
  {
    id: "dariusz-rosati",
    name: "Dariusz Rosati",
    role: "Former Minister of Foreign Affairs of Poland | Economist & Former Member of the European Parliament",
    image: dariuszRosati,
    imageClass: "object-top",
    bio: [
      "Prof. Dariusz Rosati is a Polish economist, academic, and former Minister of Foreign Affairs of Poland (1995–1997). He served two terms in the European Parliament (2004–2009 and 2014–2019) and was a member of the Polish Parliament.",
      "A professor of economics at SGH Warsaw School of Economics, he has held senior positions in international economic institutions, including advisory roles with the United Nations Economic Commission for Europe and the European Commission. He also served on the Monetary Policy Council of the National Bank of Poland. His expertise spans international economics, European integration, economic policy, and international relations.",
    ],
  },
  {
    id: "shana-penn",
    name: "Shana Penn",
    role: "Executive Director, Taube Philanthropies | Author & Polish-American Relations Advocate",
    image: shanaPenn,
    imageClass: "object-[center_40%]",
    bio: [
      "Shana Penn is the Executive Director of Taube Philanthropies, where she leads philanthropic initiatives supporting education, cultural heritage, civic engagement, and international collaboration.",
      "An author and scholar specializing in Polish history and contemporary affairs, she has played a significant role in strengthening cultural and educational ties between Poland and the United States. She also serves as Special Advisor to the Honorary Consul of the Republic of Poland in the San Francisco Bay Area. In recognition of her contributions to Polish-American relations, she was awarded the Commander's Cross of the Order of Merit of the Republic of Poland.",
    ],
  },
  {
    id: "julie-maigret-shapiro",
    name: "Julie Maigret Shapiro",
    role: "Director of Corporate Relations, CITRIS and the Banatao Institute | UC Berkeley",
    image: julieMaigretShapiro,
    imageClass: "object-center",
    bio: [
      "Julie Maigret Shapiro is the Director of Corporate Relations at CITRIS and the Banatao Institute at UC Berkeley, where she builds partnerships between industry and the institute's four-campus research ecosystem spanning UC Berkeley, UC Davis, UC Merced, and UC Santa Cruz.",
      "She brings over 15 years of experience in business development and executive education, including roles at Berkeley Executive Education at the Haas School of Business, where she developed customized learning programs for global organizations. She has also advised strategic initiatives at King Abdullah University of Science and Technology (KAUST). A UC Berkeley alumna, she is a certified executive coach through the Berkeley Executive Coaching Institute.",
    ],
  },
  {
    id: "art-chmielewski",
    name: "Art B. Chmielewski",
    role: "Project Manager, NASA Jet Propulsion Laboratory (JPL) | Space Exploration & Advanced Technologies",
    image: artChmielewskiAsset.url,
    imageClass: "object-top",
    bio: [
      "Art B. Chmielewski is a Polish-born aerospace engineer and project manager at NASA's Jet Propulsion Laboratory (JPL), with extensive experience developing and managing space missions and advanced aerospace technologies.",
      "His career includes contributions to the Galileo and Ulysses missions, as well as leadership of pioneering projects involving inflatable space structures and next-generation telescope concepts. He helped initiate NASA's Gossamer Program, exploring innovative technologies for large space-based observatories.",
      "Born in Warsaw and educated at the University of Michigan, Chmielewski has dedicated his career to advancing space exploration, engineering innovation, and international scientific collaboration.",
    ],
  },
  {
    id: "tadeusz-uhl",
    name: "Tadeusz Uhl",
    role: "Professor, AGH University of Science and Technology | Researcher & Serial Entrepreneur",
    image: tadeuszUhlAsset.url,
    imageClass: "object-center",
    bio: [
      "Prof. Tadeusz Uhl is a professor at AGH University of Science and Technology in Kraków, specializing in mechatronics, robotics, structural dynamics, and advanced engineering technologies. He has authored over 1,000 scientific publications and reports and led numerous national and international research projects.",
      "A prolific entrepreneur, he has co-founded 28 startups with his students, including EC Engineering, a global leader in rail vehicle design and engineering. His ventures span rail transportation, electric mobility, aviation, and industrial automation, collectively employing more than 500 people. His career bridges academic research, technology commercialization, and industrial innovation.",
    ],
  },
  {
    id: "pawel-morkisz",
    name: "Paweł Morkisz",
    role: "Deep Learning Algorithms Lead, NVIDIA | AI & Applied Mathematics Expert",
    image: pawelMorkiszAsset.url,
    imageClass: "object-center",
    bio: [
      "Paweł Morkisz is a Deep Learning Algorithms Lead at NVIDIA and a mathematician specializing in artificial intelligence, deep learning, and computational mathematics. His work focuses on applying advances in AI and mathematical modeling to real-world challenges.",
      "With experience spanning academia, startups, and global technology companies, he combines scientific expertise with industry leadership to bridge the gap between research and practical applications. He is also an alumnus of Stanford Graduate School of Business.",
    ],
  },
  {
    id: "bob-klein",
    name: "Bob Klein",
    role: "Founder, California Institute for Regenerative Medicine (CIRM) | Stem Cell Research Advocate",
    image: bobKleinAsset.url,
    imageClass: "object-center",
    bio: [
      "Robert N. “Bob” Klein II is a pioneering advocate for stem cell research and regenerative medicine. He led California’s Proposition 71 initiative, which established the California Institute for Regenerative Medicine (CIRM), and served as the inaugural Chair of its governing board. He later spearheaded Proposition 14 in 2020 to secure additional funding for stem cell research.",
      "A graduate of Stanford University and Stanford Law School, Klein has played a pivotal role in advancing biomedical research and supporting the development of innovative therapies. His contributions have earned him recognition as one of TIME magazine’s 100 Most Influential People and Scientific American’s 50 leading figures shaping the future of science.",
    ],
  },
  {
    id: "martin-kawalski",
    name: "Martin Kawalski",
    role: "Visiting Scholar, Stanford University | Sleep Medicine Researcher | Digital Health Innovator",
    image: martinKawalski,
    imageClass: "object-center",
    bio: [
      "Dr. Martin Kawalski is a Visiting Scholar in Stanford University’s Division of Sleep Surgery, where his research explores the relationship between sleep disruption, aging, and longevity. His work focuses on using consumer wearables to measure the effects of sleep on aging processes and leveraging artificial intelligence to improve patient education and engagement in digital health.",
      "Combining medical research with entrepreneurial experience, Dr. Kawalski has founded and led innovations in sports and lifestyle technology, including co-founding SKEO, an alpine sports safety wearable developed in collaboration with Olympic skier Bode Miller. His interdisciplinary approach bridges medicine, AI, wearable technology, and entrepreneurship to advance personalized health and wellbeing.",
    ],
  },
  {
    id: "michal-nedoszytko",
    name: "Michał Nedoszytko",
    role: "Interventional Cardiologist | Clinical AI, Abridge | Founder, Previsit.ai",
    image: michalNedoszytko,
    imageClass: "object-center",
    bio: [
      "Dr. Michał Nedoszytko is an interventional cardiologist, clinician scientist, and health technology entrepreneur specializing in the intersection of medicine, artificial intelligence, and software development. He earned his medical degree from the Medical University of Gdańsk and a PhD in cardiovascular genetics. He practiced medicine in Poland and Belgium, where he served as Head of Cardiology at CHR Mons-Hainaut/HELORA.",
      "Combining extensive clinical experience with a passion for technology, Dr. Nedoszytko has developed healthcare software and founded ventures including Previsit.ai. In February 2026, he placed third in Anthropic’s global Claude Code hackathon, competing against more than 13,000 submissions. Now based in San Francisco, he develops clinical AI solutions at Abridge, advancing the integration of artificial intelligence into healthcare delivery.",
    ],
  },
  {
    id: "joanna-jaworek-korjakowska",
    name: "Joanna Jaworek-Korjakowska",
    role: "Director, Centre of Excellence in AI, AGH University of Krakow | CEO, DataSphereLab",
    image: joannaJaworekKorjakowska,
    imageClass: "object-center",
    bio: [
      "Prof. Joanna Jaworek-Korjakowska is a leading Polish artificial intelligence researcher, entrepreneur, and expert in AI governance. She serves as Director of the Centre of Excellence in Artificial Intelligence at AGH University of Krakow, CEO of DataSphereLab, and Chair of the Scientific Council of NASK, Poland’s National Research Institute. With over 15 years of experience, her research focuses on machine learning, computer vision, explainable AI, and medical applications, particularly AI-assisted melanoma detection.",
      "She leads the ARTIQ AI Centre initiative, supported by Poland’s national research funding agencies, and actively advances responsible AI adoption and regulatory compliance. A former visiting researcher at Stanford University and alumna of the TOP 500 Innovators program, she bridges academic research, entrepreneurship, and international collaboration. In 2026, she received the title of Professor from the President of Poland and was recognized by Forbes Women Polska as one of Poland’s 25 leading women in AI.",
    ],
  },
  {
    id: "michal-majerczak",
    name: "Michał Majerczak",
    role: "Founder & CEO, Actaware | AI Entrepreneur & Former MSCI Executive",
    image: michalMajerczak,
    imageClass: "object-center",
    bio: [
      "Michał Majerczak is the Founder and CEO of Actaware, an AI intelligence platform that transforms unstructured information into contextual, verifiable insights for enterprises and investors. Previously, he spent over 15 years in leadership roles at MSCI, where he built global data teams, led strategic acquisitions and integrations, and developed financial data systems used by major asset managers.",
      "A UC Berkeley-trained decision scientist and former Polish whitewater kayaking champion, he brings a multidisciplinary perspective to technology, leadership, and innovation. He is also the co-creator of Vistula Valley, an initiative connecting entrepreneurs, technologists, and creative leaders across Poland and its global diaspora.",
    ],
  },
  {
    id: "nico-fara",
    name: "Nico Fara",
    role: "Fractional Go-to-Market Executive, Product Market Pro | U.S. Market Entry & Product Marketing",
    image: nicoFara,
    imageClass: "object-top",
    bio: [
      "Nico Fara is a go-to-market executive and entrepreneur based in San Francisco. Through Product Market Pro, she helps companies bring a new product, service or market to customers: deciding which customers to pursue first, how to package and price an offer, and how to explain its value to the people who buy it. An electrical engineer by training, she worked at Power Integrations and Legrand North America and has co-founded companies of her own. She leads Go-to-Market Working Sessions for accelerators, chambers and government-funded programs, for founders and executives from early commercialization to established companies entering new markets, in sectors from healthcare to manufacturing and software. She also hosts Why Growth Stops, a series in which investors and operators discuss what stalls growth and how founders can respond.",
    ],
  },
  {
    id: "sunil-maulik",
    name: "Sunil Maulik",
    role: "CEO, PathoVis.ai | Biotech, Deep Tech Commercialization",
    image: sunilMaulik,
    imageClass: "object-center",
    bio: [
      "Sunil Maulik is a technology executive and startup advisor with more than 30 years of experience in Silicon Valley. As CEO of PathoVis.ai, he leads a company focused on broadening access to digital pathology. He advises founders across AI, digital health, biotechnology, and semiconductors, helping them evaluate market opportunities, build product roadmaps, and develop go-to-market strategies.",
      "Sunil has mentored more than 500 startups through programs including the NIH and U.S. Department of Energy Small Business Innovation Research programs, Stanford SPARK, FundRx, and Larta Institute. His own startup experience spans five companies, two of which went public and two of which were acquired.",
    ],
  },
  {
    id: "marta-gajowa",
    name: "Marta Gajowa",
    role: "Neuroscientist & AI Entrepreneur | Founder, Stealth NeuroAI Startup | Former Researcher, UC Berkeley",
    image: martaGajowa,
    imageClass: "object-center",
    bio: [
      "Marta Gajowa is a neuroscientist and entrepreneur with 15 years of experience investigating how the brain processes information. She is currently building a NeuroAI research lab in Silicon Valley, supported by the NVIDIA Inception program, focused on developing energy-efficient AI architectures inspired by biological principles.",
      "Prior to becoming a founder, Marta spent six years as a postdoctoral researcher at UC Berkeley's Adesnik Lab, where she developed high-throughput neural connectivity mapping methods combining optogenetics, computational neuroscience, and advanced imaging technologies. Her contributions earned her the Outstanding Postdoc Award and the Postdoc Achievement Award at UC Berkeley in 2023.",
      "She holds a PhD from Université Paris Cité, where her research focused on neuronal computation and neurophysiology. Her current work bridges neuroscience, artificial intelligence, and entrepreneurship to address the growing energy and computational demands of AI.",
    ],
  },
  {
    id: "jacek-chmielewski",
    name: "Jacek Chmielewski",
    role: "Chief Information Officer, PolSV | Professor, Cracow University of Technology | Research Fellow, Auburn University",
    image: jacekChmielewski,
    imageClass: "object-center",
    bio: [
      "Jacek Chmielewski is a civil engineer, researcher, and academic with over 30 years of experience in transportation engineering, traffic modeling, road safety, and data analytics. He serves as Chief Information Officer at the Poland in Silicon Valley Center for Science, Innovation, and Entrepreneurship (PolSV), Professor at Cracow University of Technology, and Research Fellow at Auburn University in Alabama.",
      "His research focuses on transportation network planning, predictive traffic modeling, infrastructure safety, and large-scale data processing. He combines engineering expertise with software development and computational methods to address real-world transportation challenges. His current research includes collaboration with Orange Polska on vehicle speed prediction using mobile network data to improve road safety.",
    ],
  },
  {
    id: "waldemar-miksa",
    name: "Waldemar Miksa",
    role: "President, Yellow House Education | Creator of the Bilingers System | Chairman, Bilingual Future Foundation",
    image: waldemarMiksa,
    imageClass: "object-center",
    bio: [
      "Waldemar Miksa is an education entrepreneur and advocate for universal bilingual education. He serves as President of Yellow House Education and Chairman of the Bilingual Future Foundation. He is the creator of Bilingers, a comprehensive bilingual education system implemented in more than 3,000 educational institutions in cooperation with over 500 local governments, with a growing international presence.",
      "His work focuses on integrating linguistic research, educational innovation, and artificial intelligence to make early bilingual education accessible to all children. Through collaboration with academic institutions, including the University of Warsaw, he develops scalable educational solutions that support parents, educators, and public institutions.",
      "With an academic background in musicology, composition, and conducting, and professional experience in media and Polish Radio, Waldemar brings an interdisciplinary perspective to educational transformation and the responsible application of AI in early childhood education.",
    ],
  },
  {
    id: "patrick-consorti",
    name: "Patrick Consorti",
    role: "Founder & Managing Partner, Bridge2 | Strategic Advisor, PolSV | Investor & Board Member",
    image: patrickConsorti,
    imageClass: "object-center",
    bio: [
      "Patrick Consorti is a Silicon Valley entrepreneur, investor, and strategic advisor specializing in international business development, innovation strategy, and technology commercialization. As Founder and Managing Partner of Bridge2, he has spent over 14 years advising governments, corporations, and senior executives on U.S. market entry, growth strategies, access to capital, and international partnerships.",
      "Patrick serves as a Strategic Advisor to PolSV, a Board Member of Vistula Valley and Chargebotic, and an investor in HyLight. He holds an MBA in International Business Management from the Thunderbird School of Global Management.",
      "In November 2026, Patrick was awarded the Bene Merito Honorary Decoration by Poland's Minister of Foreign Affairs in recognition of his contributions to strengthening Poland's international relationships and fostering collaboration between Poland and the United States.",
    ],
  },
  {
    id: "robert-grey",
    name: "Robert Grey",
    role: "Chancellor, University of Warsaw | Former Deputy Minister of Foreign Affairs, Poland",
    image: robertGrey,
    imageClass: "object-center",
    bio: [
      "Robert Grey is Chancellor of the University of Warsaw. His work focuses on institutional development, international academic cooperation, and partnerships between academia, industry, and government. He is particularly interested in the role of artificial intelligence in modern management, governance, and economic policymaking.",
      "He previously served as Poland's Deputy Minister of Foreign Affairs with responsibility for economic diplomacy, where he helped build international partnerships and supported Polish companies expanding into new markets.",
    ],
  },
  {
    id: "michal-adamkiewicz",
    name: "Michał Adamkiewicz",
    role: "Director of Platform R&D, WindBorne Systems",
    image: michalAdamkiewicz,
    imageClass: "object-center",
    bio: [
      "Michał Adamkiewicz is Director of Platform R&D at WindBorne Systems, which flies a global constellation of weather balloons and uses their data to build AI weather forecasts. He got involved when the project was still a group of Stanford undergraduates launching balloons for fun. He holds bachelor's and master's degrees in Electrical Engineering from Stanford, where his research focused on using neural representations for robot navigation. As a master's student he created a hands-on mechatronics course, and after graduating he came back to teach it as an Adjunct Lecturer.",
      "In Poland, Michał was part of a Ministry of Science advisory group on technology transfer in 2025–26. He also co-created and helps run ADAMED SmartUP, a science program for high school students that drew over 80,000 registrations in its first 11 editions.",
    ],
  },
  {
    id: "lamia-youseff",
    name: "Lamia Youseff",
    role: "AI & Cloud Computing Expert | Founder, JazzComputing | Founding Engineer, Google Cloud Platform",
    image: lamiaYouseff,
    imageClass: "object-center",
    bio: [
      "Dr. Lamia Youseff is an industry leader in artificial intelligence and cloud computing. She has over 25 years of experience spanning Big Tech companies like Google, Microsoft, Facebook, and Apple as well as top academic research institutions including Stanford, MIT, and UCSB.",
      "Dr. Youseff holds a Ph.D. and Postdoc in computer science from MIT and UCSB. She also earned a Master's degree in management and strategy from the Stanford Graduate School of Business. This unique combination of deep technical expertise and business strategy positions her at the forefront of advanced technology.",
      "As a founding engineer of Google Cloud Platform (GCP) and early product manager for Google Cloud Storage (GCS), Dr. Youseff was instrumental in the formation and growth of Google's cloud business. She also served as a principal architect at Microsoft Azure where she led the migration of Fortune 500 companies to the Azure platform. Additionally, she led leadership and executive roles at Facebook AI infrastructure and at Apple Ads AI/ML Platforms. Her illustrious career in academia and BigTech industry, in addition to her unique positional advantage at the heart of the technology world in Silicon Valley keep her at the pulse of new developments in the AI field.",
      "She currently runs the technology consulting firm JazzComputing.com and advises investors and Fortune 500 executives on AI strategy and implementation. Additionally, she is a tech advisor to cutting-edge startups in generative AI and remains deeply connected to emerging developments. With her unmatched and diverse experience spanning research, tech, and business, Dr. Youseff is an indispensable guide to navigating the AI and Tech Strategy landscape.",
    ],
  },
  {
    id: "agata-mroczkowska",
    name: "Agata Mroczkowska",
    role: "Founder & Managing Partner at Teleport | 2x Unicorn GTM | ex-Booksy, ex-Rocket Internet | Forbes 30u30",
    image: agataMroczkowska,
    imageClass: "object-center",
    bio: [
      "Agata Mroczkowska is the Founder and Managing Partner of Teleport, a San Francisco accelerator and fund for top European founders to win the US. GTM-focused, based at Shack15, where Silicon Valley's best founders and investors meet.",
      "Agata ran GTM at two unicorns. As employee #1 at Booksy, she built its markets in the US, Spain, France and around the world, scaling it from zero to 40M users and into the top 5 apps in the US. She then co-founded Smartschool (AI edtech) and took it to the US. Forbes 30 Under 30. Born in Poland, based in SF.",
    ],
  },
  {
    id: "sina-farzaneh",
    name: "Sina Farzaneh",
    role: "VP of Marketing, TrueNAS",
    image: sinaFarzanehAsset.url,
    imageClass: "object-center",
    bio: [
      "Sina Farzaneh is a marketing executive and two-time founder with extensive international experience in brand positioning, go-to-market strategy, and community-led growth. As VP of Marketing at TrueNAS, he leads the positioning and marketing strategy of the world's most widely adopted storage platform, competing with the established enterprise storage incumbents.",
      "Prior to joining TrueNAS, Sina spent 15 years as an entrepreneur in China. He co-founded Advocacy, an award-winning word-of-mouth marketing agency, and Pullpath, a digital platform that enabled millions of community engagements for global brands. He has led marketing initiatives for L’Oréal, P&G, Heineken, and Unilever across 20 countries and taught marketing at Fudan University in Shanghai, China.",
      "Sina holds degrees in cultural anthropology and philosophy from the University of California, Santa Barbara, and serves on the board of the Palo Alto Museum.",
    ],
  },
  {
    id: "gaia-montelatici",
    name: "Gaia Montelatici",
    role: "Startup & Entrepreneurship Ecosystem Leader | Europe–US Innovation Programs | AI, Climate & Deep Tech",
    image: gaiaMontelaticiAsset.url,
    imageClass: "object-center",
    bio: [
      "Gaia Montelatici is a Berkeley-based cross-border ecosystem builder with 25+ years architecting venture and market-entry programs at the intersection of climate tech, AI, and regenerative economy sectors between Europe and the US. She collaborates with Thruline Networks as a Business Development & Ecosystem Partner, bringing her cross-border network into Thruline's pipeline of regenerative-economy ventures. Through Studio X Ventures, she designs US market-entry strategies for European climate and deep-tech founders.",
      "She most recently led the CleanTech & GreenTech Program at INNOVIT, and spent twelve years as Co-Founder & Chief Innovation Officer of Impact Hub Belgrade, securing $5M+ in public funding and launching Serbia's first women angel network.",
      "A cultural anthropologist by training (M.A., Arizona State University), she brings a distinctive lens to reading context and building trust across borders and institutions.",
    ],
  },
  {
    id: "whitney-hischier",
    name: "Whitney Hischier",
    role: "Lecturer, Haas School of Business, UC Berkeley",
    image: whitneyHischierAsset.url,
    imageClass: "object-center",
    bio: [
      "Whitney Hischier is a member of the Continuing Professional Faculty at UC Berkeley's Haas School of Business, specializing in Entrepreneurship & Innovation and Management of Organizations.",
      "She previously served as Assistant Dean at Berkeley Haas and holds an MBA from UC Berkeley and a BA from Stanford University.",
    ],
  },
  {
    id: "matthew-rappaport",
    name: "Matthew Rappaport",
    role: "General Partner, Berkeley Gateway Accelerator; Co-Founder and Director, UC Berkeley Deep Tech Innovation Lab",
    image: matthewRappaportAsset.url,
    imageClass: "object-center",
    bio: [
      "Matt Rappaport is an investor, entrepreneur, and educator with over 20 years of experience in intellectual property strategy, innovation management, and deep-tech commercialization.",
      "As General Partner at Berkeley Gateway Accelerator, he invests in early-stage companies developing breakthrough technologies, with a particular focus on climate technology, semiconductors, and healthcare innovation.",
      "He is Co-Founder, Director, and faculty member of the UC Berkeley Deep Tech Innovation Lab, where he leads interdisciplinary research and education programs connecting academic research with commercial opportunities. He mentors hundreds of students annually through real-world technology commercialization projects and teaches at UC Berkeley's Fung Institute for Engineering Leadership.",
      "Matt is also Co-Founder and President of IP Checkups, where he advises technology companies and investors on intellectual property strategy, patent analytics, and technology due diligence.",
    ],
  },
  {
    id: "bill-burnett",
    name: "Bill Burnett",
    role: "Executive Director of the Design Program at Stanford, Adjunct Professor, Mechanical Engineering, Stanford",
    image: billBurnettAsset.url,
    imageClass: "object-center",
    bio: [
      "After years of drawing cars and airplanes under his Grandmother’s sewing machine, Bill Burnett went off to the University and discovered, much to his surprise, that there were people in the world who did this kind of thing everyday (without the sewing machine) and they were called designers. 45 years, five companies, and a couple of thousand students later Bill is still drawing and building things, teaching others how to do the same, and quietly enjoying the fact that no one has discovered that he is having too much fun.",
      "Bill Burnett is an Adjunct Professor and the Executive Director of the Life Design Lab at Stanford. He received his Bachelors of Science and Masters of Science in Product Design at Stanford and has worked in start-ups and Fortune 100 companies, including seven years at Apple designing award-winning laptops and a number of years in the toy industry designing Star Wars action toys.",
      "He holds a number of mechanical and design patents and design awards, and, in addition to his duties at Stanford, he advises several of his students’ startup companies.",
    ],
  },
  {
    id: "dione-rossiter",
    name: "Dione Rossiter",
    role: "Executive Director, Science at Cal, UC Berkeley",
    image: dioneRossiterAsset.url,
    imageClass: "object-center",
    bio: [
      "Dr. Dione (Dee) Rossiter is a science communication, engagement, and outreach specialist with extensive experience developing initiatives that connect scientific research with broader audiences across academia, government, nonprofits, and industry.",
      "As Executive Director of Science at Cal at UC Berkeley, she leads efforts to strengthen public engagement with science and make scientific research more accessible.",
      "Previously, she served as Scientific Programs & Outreach Manager at the Carnegie Institution for Science and Director of the Mass Media Fellowship at the American Association for the Advancement of Science (AAAS), where she facilitated opportunities for scientists to communicate their research through national media outlets.",
      "Dee holds a bachelor's degree from UC Berkeley and a Ph.D. from UC Santa Cruz, both in Earth and Planetary Sciences.",
    ],
  },
  {
    id: "alex-mocarski",
    name: "Alex Mocarski",
    role: "AI and People Analytics, Intel",
    image: alexMocarskiAsset.url,
    imageClass: "object-center",
    bio: [
      "Alex Mocarski is a Polish-American technology professional with experience in artificial intelligence, data science, and people analytics. At Intel, he develops AI-driven and analytical tools to address business challenges and support talent strategy.",
      "Raised in a bilingual Polish-American household, Alex has maintained strong ties to the Polish community, previously leading the Cornell Society of Polish Students and volunteering at a Polish language school in Bridgeport.",
      "As a member of the Poland in Silicon Valley Center team, Alex combines his technical expertise and bicultural background to support Polish researchers, entrepreneurs, and innovators in navigating the Silicon Valley ecosystem. His interests include applied AI, talent development, mentorship, and building lasting connections between Poland and the United States.",
    ],
  },
  {
    id: "tomasz-zawistowski",
    name: "Tomasz Zawistowski",
    role: "Deputy Director for Technology Development, Space Research Centre, Polish Academy of Sciences",
    image: tomaszZawistowskiAsset.url,
    imageClass: "object-center",
    bio: [
      "Dr. Tomasz Zawistowski is a space technology expert and mechanical engineer serving as Deputy Director for Technology Development at the Space Research Centre of the Polish Academy of Sciences (CBK PAN).",
      "His professional experience encompasses satellite technology, space instrumentation, and the development of engineering solutions for scientific space missions. He has contributed to several national and international space projects, including the BRITE-PL satellite constellation (Heweliusz), EagleEye, Hypersat, the CaSSIS imaging system for the ExoMars mission, and the HYDRA instrument.",
      "He holds an MSc in Mechanical Engineering from Gdańsk University of Technology and a PhD in Mechanics from the Polish Academy of Sciences.",
    ],
  },
  {
    id: "cyryl-kozaczewski",
    name: "Cyryl Kozaczewski",
    role: "Board Member, Hynfra Capital | Former Ambassador of Poland to Japan",
    image: cyrylKozaczewskiAsset.url,
    imageClass: "object-center",
    bio: [
      "Cyryl Kozaczewski is currently Board Advisor to Hynfra, a Polish developer of global green hydrogen and ammonia projects, as well as Board Member of the company's Luxembourg-based Capital Fund. Over nearly three decades at Poland's Ministry of Foreign Affairs, he served as Ambassador to Japan, Political Director and Head of the Polish Office in Taipei, after postings in Seoul and at Poland's Permanent Representation to NATO.",
      "He brings deep expertise in European security, EU foreign policy and Asia-Pacific affairs, and helps companies and institutions to engage with decision-makers in Poland, Japan and Taiwan. He studied international relations at the University of Warsaw and security policy at the Geneva Centre for Security Policy, and works in Polish, English and French.",
    ],
  },
  {
    id: "john-ricci",
    name: "John Ricci",
    role: "Managing Director, US ANGELS",
    image: johnRicciAsset.url,
    imageClass: "object-center",
    bio: [
      "John Ricci is a Silicon Valley investor, startup advisor, and mentor with expertise in venture financing, business strategy, and international market expansion. As Managing Director of US ANGELS, he leads an angel investor group connecting early-stage companies with investment opportunities across technology, life sciences, and cleantech.",
      "John is also part of the K2X Capital investment team and serves as an advisor and mentor at Alchemist Accelerator and Plug and Play. He supports entrepreneurs in fundraising, go-to-market strategy, business development, sales, and growth, with a particular focus on helping international companies enter and scale in the US market.",
      "Through his involvement with VENTURE Forum, he brings together founders and investors from around the world, facilitating investment opportunities and strategic partnerships.",
    ],
  },
  {
    id: "bogdan-klich",
    name: "Bogdan Klich",
    role: "Head of Mission, Embassy of the Republic of Poland",
    image: bogdanKlichAsset.url,
    imageClass: "object-top",
    bio: [
      "Bogdan Klich is the Head of Mission in the Embassy of the Republic of Poland as of November 18, 2024. He was a Senator in the Polish Parliament between 2011 and 2024, serving as Minority Leader of the Polish Senate from 2015 to 2019. He also served as Poland’s Minister of Defence from 2007 to 2011 and was a Member of the European Parliament.",
      "Earlier in his career, he managed the Information Department at the State TV Centre in Krakow (1990–1992), led the International Centre for Development of Democracy in Krakow (1993–1999), and headed the Institute for Strategic Studies (1999–2003). In 1998 and 1999, he served as an Adviser to the government plenipotentiary for Poland’s accession negotiations with the EU.",
      "He graduated from the Faculty of Medicine at the Krakow Medical Academy and the Faculty of Philosophy and History at the Jagiellonian University, where he also lectured at the Institute of European Studies. He has authored numerous publications on foreign policy and international security, and in the late 1970s and 1980s was active in the democratic opposition movement.",
    ],
  },
];

// Shared by the admin email generator so participant affiliations have one source of truth.
export const speakerAffiliations: Record<string, string> = Object.fromEntries(
  speakers.map((speaker) => [speaker.name, speaker.role]),
);

// The speaker social image generator reads names, roles and photos from the same list.
export const speakerCards: { id: string; name: string; role: string; image: string }[] = speakers
  .filter((speaker) => speaker.id !== "wojciech-balczun")
  .map((speaker) => ({ id: speaker.id, name: speaker.name, role: speaker.role, image: speaker.image as string }))
  .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

// Agenda hover cards read bios from the same speaker list so each bio has one source of truth.
export const speakerBios: Record<string, { role: string; bio: string[] }> = Object.fromEntries(
  speakers.map((speaker) => [speaker.name, { role: speaker.role, bio: speaker.bio }]),
);

// Speakers kept in the list below but not shown on the page. Remove an id here to publish the card again.
const hiddenSpeakerIds = ["wojciech-balczun"];
// Names are compared ignoring case and diacritics, so "Łukasz" sits under L and "Paweł" under P.
const speakerCollator = new Intl.Collator("en", { sensitivity: "base" });
// Surname = the last word of the name, so middle initials ("Alojzy Z. Nowak") sort under N.
const surnameOf = (name: string) => name.trim().split(/\s+/).slice(-1)[0];
// Speakers pinned to the front of the grid, in this order; everyone else stays alphabetical by surname.
const pinnedSpeakerIds = ["marcin-kulasek", "michal-jaros", "dariusz-rosati", "dianne-taube"];
const pinRank = (id: string) => {
  const i = pinnedSpeakerIds.indexOf(id);
  return i === -1 ? pinnedSpeakerIds.length : i;
};
const visibleSpeakers = speakers
  .filter((s) => !hiddenSpeakerIds.includes(s.id))
  .sort(
    (a, b) =>
      pinRank(a.id) - pinRank(b.id) ||
      speakerCollator.compare(surnameOf(a.name), surnameOf(b.name)) ||
      speakerCollator.compare(a.name, b.name),
  );

export const SpeakersSection = () => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeSpeaker = visibleSpeakers.find((s) => s.id === activeId) || null;

  useEffect(() => {
    if (!activeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId]);

  return (
    <section id="speakers" className="navy-band px-10 md:px-16 py-20 md:py-28">
      <p className="text-white/50 text-[11px] font-light tracking-[0.3em] uppercase mb-4">
        Featured Voices
      </p>
      <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-white mb-4">
        Speakers
      </h2>
      <p className="text-white/70 text-base md:text-lg font-extralight leading-relaxed max-w-3xl">
        Leaders shaping the future of science, technology, and innovation.
      </p>

      <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 md:gap-6">
        {visibleSpeakers.map((speaker) => (
          <div
            key={speaker.id}
            className="flex h-full flex-col overflow-hidden border border-white/10 bg-white/[0.04] backdrop-blur-sm transition-colors hover:bg-white/[0.07]"
          >
            <button
              type="button"
              onClick={() => setActiveId(speaker.id)}
              className="flex flex-1 flex-col text-left focus:outline-none focus:ring-2 focus:ring-summit-accent/50"
            >
              <div className="aspect-[10/13] w-full overflow-hidden shrink-0">
                <img
                  src={speaker.image}
                  alt={speaker.name}
                  className={`w-full h-full object-cover transition-transform duration-500 hover:scale-105 ${speaker.imageClass || "object-center"}`}
                />
              </div>
              <div className="p-4 md:p-5 flex flex-col items-start">
                <h3 className="font-display text-lg md:text-xl font-semibold text-white leading-tight">
                  {speaker.name.split(" ").slice(0, -1).join(" ")}
                  <br />
                  {speaker.name.split(" ").slice(-1)}
                </h3>
                <p className="text-summit-accent text-xs md:text-sm font-light mt-1 leading-snug">
                  {speaker.role}
                </p>
              </div>
            </button>
            <div className="mt-auto flex items-center justify-between gap-3 px-4 pb-4 md:px-5 md:pb-5">
              <button
                type="button"
                onClick={() => setActiveId(speaker.id)}
                className="inline-flex items-center gap-2 whitespace-nowrap text-white/70 text-xs md:text-sm font-light hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-summit-accent/50"
              >
                Read bio
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      <Link
        to="/suggest-speaker"
        className="mt-8 inline-flex items-center gap-2 rounded-none border border-white/25 bg-white/10 px-7 py-3 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#0A0A0A]"
      >
        Suggest a Speaker
      </Link>

      {activeSpeaker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setActiveId(null)}
          aria-modal="true"
          role="dialog"
        >
          <div
            className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-none border border-white/10 bg-[#0B1A3F] p-8 md:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveId(null)}
              className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X className="h-6 w-6" strokeWidth={1.5} />
            </button>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="w-full md:w-1/3 shrink-0">
                <img
                  src={activeSpeaker.image}
                  alt={activeSpeaker.name}
                  className="w-full aspect-[4/5] object-cover rounded-none"
                />
              </div>
              <div>
                <h3 className="font-display text-2xl md:text-3xl font-semibold text-white">
                  {activeSpeaker.name}
                </h3>
                <p className="text-summit-accent text-sm font-light mt-1">
                  {activeSpeaker.role}
                </p>
                <div className="mt-5 space-y-4 text-white/80 text-base font-extralight leading-relaxed">
                  {activeSpeaker.bio.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

/* 5. Why TOP1000 */
const whyItems = [
  {
    title: "From Research to Market",
    icon: FlaskConical,
    body: "Move beyond publications and technical validation toward commercialization.",
  },
  {
    title: "Silicon Valley Network",
    icon: Network,
    body: "Direct access to researchers, founders, investors, mentors, and industry leaders.",
  },
  {
    title: "Personalized Commercialization Path",
    icon: Route,
    body: "Each participant follows a customized pathway informed by an Innovation Readiness assessment.",
  },
  {
    title: "Long-Term Collaboration",
    icon: Handshake,
    body: "Become part of an ongoing Poland–Silicon Valley innovation network.",
  },
];

export const WhySection = () => (
  <Section id="why" eyebrow="Why TOP1000?" title="What Participants Take Home">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {whyItems.map((w) => (
        <Card key={w.title} className="rounded-none transition-colors hover:bg-white/[0.07]">
          <w.icon className="h-9 w-9 md:h-10 md:w-10 text-summit-accent" strokeWidth={1.25} />
          <h3 className="font-display text-xl md:text-2xl font-semibold text-white mt-5">{w.title}</h3>
          <p className="text-white/70 text-base md:text-lg font-extralight leading-relaxed mt-3">{w.body}</p>
        </Card>
      ))}
    </div>
  </Section>
);

/* 6. Venues */
export const VenuesSection = () => (
  <section id="venues" className="navy-band px-10 md:px-16 py-20 md:py-28">
    <p className="text-white/50 text-[11px] font-light tracking-[0.3em] uppercase mb-4">Venues</p>
    <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-white mb-10 md:mb-14">
      A Four-Venue Silicon Valley Experience
    </h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
      {[
        { name: "UC San Francisco", img: venueUcsf },
        { name: "Stanford University", img: venueStanford, cropBottomEdge: true },
        { name: "UC Berkeley", img: venueBerkeley, cropBottomEdge: true },
        { name: "Computer History Museum, Mountain View", img: venueChm },
      ].map((v) => (
        <div key={v.name} className="border border-white/10 bg-white/[0.04] overflow-hidden">
          <div className="w-full h-44 md:h-48 overflow-hidden">
            <img
              src={v.img}
              alt={`${v.name} venue`}
              width={1024}
              height={768}
              loading="lazy"
              className={`block w-full h-full object-cover ${
                v.cropBottomEdge ? "object-top scale-[1.02]" : "object-center"
              }`}
            />
          </div>
          <div className="p-5 text-center">
            <span className="font-display text-lg md:text-xl font-semibold text-white">{v.name}</span>
          </div>
        </div>
      ))}
    </div>
  </section>
);

/* 7. Program Experience */
const days = [
  {
    day: "Day 1",
    date: "Dec 14",
    venue: "UC San Francisco",
    title: "Biomed, Education & Innovation Readiness",
    items: ["AI in healthcare and education", "Stem cell innovation", "Innovation & technology readiness", "Commercial opportunity workshops"],
  },
  {
    day: "Day 2",
    date: "Dec 15",
    venue: "Stanford University",
    title: "AI, Dual-Use & Intellectual Property",
    items: ["AI, energy & sustainability", "Defense tech & semiconductors", "Intellectual property workshops", "Networking & gala dinner"],
  },
  {
    day: "Day 3",
    date: "Dec 16",
    venue: "UC Berkeley",
    title: "Space, Aviation & Pitch Preparation",
    items: ["Aerospace innovation & startups", "Space security & deep learning", "Pitching & poster rehearsals", "Investor Q&A practice"],
  },
  {
    day: "Day 4",
    date: "Dec 17",
    venue: "Computer History Museum",
    title: "Commercialization, Capital & Showcase",
    items: ["Deep tech go-to-market strategies", "Angel & VC funding", "Startup pitches & poster showcase", "Investor meetings & closing reception"],
  },
];

export const ProgramSection = () => (
  <Section id="program" eyebrow="Program Experience" title="Four Intensive Days">
    <p className="text-white/70 text-sm md:text-base font-extralight leading-snug -mt-6 mb-10 md:-mt-8 md:mb-14">
      Explore the initial agenda. Additional speakers, workshops, and program details will be announced as the Summit approaches.
    </p>
    <div className="grid md:grid-cols-2 gap-4 md:gap-6">
      {days.map((d) => (
        <Card key={d.day}>
          <div className="flex items-baseline gap-3">
            <span className="font-display text-sm font-semibold text-summit-accent uppercase tracking-widest">
              {d.day}
            </span>
            <span className="text-white/40 text-sm md:text-base font-light">· {d.date} · {d.venue}</span>
          </div>
          <h3 className="font-display text-xl md:text-2xl font-semibold text-white mt-3">{d.title}</h3>
          <ul className="mt-4 space-y-2">
            {d.items.map((i) => (
              <li key={i} className="text-white/70 text-sm md:text-base font-extralight pl-4 -indent-4 leading-relaxed">
                <span className="text-summit-accent mr-2">•</span>
                {i}
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
    <Link
      to="/agenda"
      className="mt-8 inline-flex items-center gap-2 rounded-none border border-white/25 bg-white/10 px-7 py-3 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#0A0A0A]"
    >
      View full agenda
    </Link>
  </Section>
);


export const CommunityDaySection = () => (
  <Section id="community-day" eyebrow="December 17, 2026 · Computer History Museum" title="Community Day" className="navy-band">
    <div className="max-w-3xl">
      <div className="space-y-5 text-base font-extralight leading-relaxed text-summit-muted md:text-lg">
        <p>
          Join us for the final day of the TOP 1000 Innovators of Poland in Silicon Valley Summit,
          open to the wider Silicon Valley community.
        </p>
        <p>
          Connect with Polish researchers, entrepreneurs, investors, and technology leaders, and discover
          emerging technologies and opportunities for collaboration.
        </p>
      </div>
      <a
        href="https://luma.com/vq70o4hc"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-flex items-center gap-2 rounded-none border border-summit-foreground/25 bg-summit-foreground/10 px-7 py-3 text-sm font-semibold text-summit-foreground backdrop-blur-md transition-colors hover:bg-summit-foreground hover:text-summit"
      >
        Register on Luma <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </a>
      <p className="mt-4 text-sm font-extralight leading-relaxed text-summit-muted">
        Registration is required. Space is limited, and all registrations are subject to approval.
      </p>
    </div>
  </Section>
);

/* 8. Previous Summit */
export const PreviousSummitSection = () => (
  <Section id="2025" eyebrow="Previous Summit" title="Built on a Successful Inaugural Cohort" className="navy-band">
    <p className="text-white/50 text-xs uppercase tracking-[0.3em] font-light">December 2025</p>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mt-8">
      {[
        { n: "200", l: "Researchers" },
        { n: "100+", l: "Innovation projects" },
        { n: "12", l: "Universities" },
        { n: "4", l: "Intensive days" },
      ].map((s) => (
        <Card key={s.l}>
          <div className="font-display text-4xl md:text-5xl font-bold text-white tabular-nums">{s.n}</div>
          <div className="text-white/60 text-xs uppercase tracking-widest mt-2 font-light">{s.l}</div>
        </Card>
      ))}
    </div>
    <div className="mt-6 -mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto overscroll-x-none [scrollbar-width:thin]">
      <div className="flex gap-4 min-w-max pb-2">
        {[
          { src: summitStanfordGroup, alt: "Summit participants in front of Stanford Memorial Church" },
          { src: summitStage, alt: "Opening remarks on stage at Stanford University" },
          { src: summitPanel, alt: "Panel discussion at the 2025 inaugural summit" },
          { src: summitOpenAi, alt: "Interview with OpenAI technical lead Lukasz Kaiser" },
          { src: summitCertificates, alt: "Participants receiving certificates of participation" },
        ].map((p) => (
          <div key={p.alt} className="rounded-none border border-white/10 overflow-hidden shrink-0">
            <img src={p.src} alt={p.alt} loading="lazy" className="block h-40 md:h-48 w-auto object-cover" />
          </div>
        ))}
      </div>
    </div>


  </Section>
);

/* 9. Partners */
const taubePhilanthropies = taubePhilanthropiesAsset.url;
const renaissanceDevelopments = renaissanceDevelopmentsAsset.url;
const sfStartupLabs = sfStartupLabsAsset.url;
const zbp = zbpAsset.url;
const parpPfr = parpPfrAsset.url;
const paih = paihAsset.url;
const ministry = ministryAsset.url;
const ministerScience = ministerScienceAsset.url;
const ncbr = ncbrAsset.url;
const pan = panAsset.url;
const lukasiewicz = lukasiewiczAsset.url;
const ministerForeign = ministerForeignAsset.url;
const ministerDigital = ministerDigitalAsset.url;
const honoraryConsulate = honoraryConsulateAsset.url;
const gum = gumAsset.url;
const ministryEnergy = ministryEnergyAsset.url;

type Partner = {
  name: string;
  href: string;
  img: string;
  imgClass: string;
};

const organizers: Partner[] = [
  {
    name: "Poland in Silicon Valley Center for Science, Innovation, and Entrepreneurship",
    href: "https://www.polsv.org",
    img: "/assets/polsv-logo-color-dark-bg.svg",
    imgClass: "h-28 md:h-32 w-auto object-contain",
  },
  {
    name: "Taube Philanthropies",
    href: "https://taubephilanthropies.org/",
    img: taubePhilanthropies,
    imgClass: "h-20 md:h-28 w-auto object-contain",
  },
];

const sponsorsAndPartners: Partner[] = [
  {
    name: "Bilingers",
    href: "https://bilingers.com/en/",
    img: bilingersAsset.url,
    imgClass: "h-16 md:h-24 w-auto object-contain",
  },
  {
    name: "South Bay Solutions",
    href: "https://southbaysolutions.com/",
    img: sbsSolutionsLogo,
    imgClass: "h-16 md:h-28 w-auto object-contain",
  },
  {
    name: "City of Katowice",
    href: "https://www.katowice.eu/en",
    img: katowiceAsset.url,
    imgClass: "h-16 md:h-24 w-auto object-contain",
  },
  {
    name: "Katowice Gaming and Technology Hub",
    href: "https://invest.katowice.eu/en/support-and-incentives-for-investors/katowice-gaming-and-technology-hub/",
    img: katowiceShaftAsset.url,
    imgClass: "h-14 md:h-20 w-auto object-contain",
  },
  {
    name: "Renaissance Developments Group S.A.",
    href: "https://www.rdgeurope.com/",
    img: renaissanceDevelopments,
    imgClass: "h-20 md:h-28 w-auto object-contain",
  },
  {
    name: "Volkswagen",
    href: "https://www.vw.com/",
    img: volkswagenAsset.url,
    imgClass: "h-10 md:h-14 w-auto object-contain",
  },
  {
    name: "SF Startup Labs",
    href: "https://sfstartuplabs.com/",
    img: sfStartupLabs,
    imgClass: "h-14 md:h-20 w-auto object-contain",
  },
  {
    name: "Pillsbury Law",
    href: "https://www.pillsburylaw.com/",
    img: pillsburyLawAsset.url,
    imgClass: "h-14 md:h-16 w-auto object-contain",
  },
];

const honoraryPatronage: Partner[] = [
  {
    name: "Minister of Foreign Affairs, Republic of Poland",
    href: "https://www.gov.pl/web/diplomacy",
    img: ministerForeign,
    imgClass: "h-14 md:h-20 w-auto object-contain",
  },
  {
    name: "Minister of Digital Affairs, Republic of Poland",
    href: "https://www.gov.pl/web/cyfryzacja",
    img: ministerDigital,
    imgClass: "h-14 md:h-20 w-auto object-contain",
  },
  {
    name: "Minister of Science and Higher Education, Republic of Poland",
    href: "https://www.gov.pl/web/science/",
    img: ministerScience,
    imgClass: "h-12 md:h-20 w-auto object-contain",
  },
  {
    name: "Ministry of Economic Development and Technology, Republic of Poland",
    href: "https://www.gov.pl/web/development-technology/",
    img: ministry,
    imgClass: "h-9 md:h-14 w-auto object-contain",
  },
  {
    name: "Ministry of Energy, Republic of Poland",
    href: "https://www.gov.pl/web/energia",
    img: ministryEnergy,
    imgClass: "h-14 md:h-20 w-auto object-contain",
  },
  {
    name: "Polish Academy of Sciences",
    href: "https://pan.pl/en/",
    img: pan,
    imgClass: "h-24 md:h-28 w-auto object-contain",
  },
  {
    name: "President of the Central Office of Measures (GUM)",
    href: "https://www.gum.gov.pl/en/",
    img: gum,
    imgClass: "h-16 md:h-24 w-auto object-contain",
  },
  {
    name: "Honorary Consulate of the Republic of Poland in San Francisco",
    href: "https://sanfrancisco.consulate.gov.pl/",
    img: honoraryConsulate,
    imgClass: "h-16 md:h-24 w-auto object-contain",
  },
  {
    name: "National Centre for Research and Development",
    href: "https://www.gov.pl/web/ncbr-en",
    img: ncbr,
    imgClass: "h-14 md:h-20 w-auto object-contain",
  },
  {
    name: "Polish Agency for Enterprise Development",
    href: "https://en.parp.gov.pl/",
    img: parpPfr,
    imgClass: "h-14 md:h-20 w-auto object-contain",
  },
  {
    name: "Polish Investment and Trade Agency",
    href: "https://www.paih.gov.pl/en/",
    img: paih,
    imgClass: "h-14 md:h-20 w-auto object-contain",
  },
  {
    name: "Łukasiewicz Research Network",
    href: "https://lukasiewicz.gov.pl/en/",
    img: lukasiewicz,
    imgClass: "h-24 md:h-28 w-auto object-contain",
  },
  {
    name: "Związek Banków Polskich",
    href: "https://www.zbp.pl/",
    img: zbp,
    imgClass: "h-14 md:h-24 w-auto object-contain",
  },
];

const PARTNER_COLS = "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4";
const PARTNER_MAX_W = "max-w-[1600px]";

const partnerGroups = [
  {
    label: "Organizers",
    partners: organizers,
    cols: PARTNER_COLS,
    maxW: PARTNER_MAX_W,
  },
  {
    label: "Honorary Patronage",
    partners: honoraryPatronage,
    cols: PARTNER_COLS,
    maxW: PARTNER_MAX_W,
  },
  {
    label: "Sponsors & Partners",
    partners: sponsorsAndPartners,
    cols: PARTNER_COLS,
    maxW: PARTNER_MAX_W,
  },
];

export const PartnersSection = () => (
  <section id="partners" className="px-10 md:px-16 py-14 md:py-20">
    <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-white mb-6 md:mb-8">
      Partners
    </h2>
    <div className="space-y-10 md:space-y-12">
      {partnerGroups.map((group) => (
        <div key={group.label}>
          <h3 className="text-[11px] md:text-xs uppercase tracking-[0.28em] font-light text-white/45 mb-3">
            {group.label}
          </h3>
          <div className={`grid gap-3 ${group.cols} ${group.maxW}`}>
            {group.partners.map((p) => (
              <a
                key={p.name}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col items-center justify-center gap-2 border border-white/10 px-3 py-3 transition-colors duration-300 hover:border-white/25"
              >
                <span className="flex h-28 w-full items-center justify-center md:h-32">
                  <img
                    src={p.img}
                    alt={p.name}
                    loading="lazy"
                    className={`${p.imgClass} max-w-full`}
                  />
                </span>
                <span className="text-center text-[11px] md:text-xs font-light leading-snug text-white/80 transition-colors group-hover:text-white">
                  {p.name}
                </span>
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  </section>
);

/* 10. Tickets */
const tiers = [
  {
    name: "University",
    price: "$4,499",
    note: "Standard rate",
    featured: false,
    href: "/tickets-2?type=university",
    body: "For researchers, faculty, university leaders, and university technology transfer officers seeking to accelerate innovation, commercialization, and international collaboration.",
  },
  {
    name: "Business",
    price: "$6,499",
    note: "Standard rate",
    featured: false,
    href: "/tickets-2?type=business",
    body: "For entrepreneurs, startups, investors, corporate innovators, and industry leaders looking to build partnerships, explore emerging technologies, and connect with Silicon Valley's innovation ecosystem.",
  },
];

export const TicketsSection = () => (
  <Section id="tickets" eyebrow="Tickets" title="Secure Your Seat">
    <div className="grid md:grid-cols-2 gap-4 md:gap-6">
      {tiers.map((t) => (
        <Card
          key={t.name}
          className={t.featured ? "border-[#C70828]/50 bg-[#C70828]/[0.08]" : ""}
        >
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-display text-xl md:text-2xl font-semibold text-white">{t.name}</h3>
            <span className="font-display text-2xl md:text-3xl font-bold text-white tabular-nums whitespace-nowrap">
              {t.price}
            </span>
          </div>
          <p
            className={`text-xs uppercase tracking-[0.2em] font-light mt-2 ${
              t.featured ? "text-summit-accent" : "text-white/40"
            }`}
          >
            {t.note}
          </p>
          <p className="text-white/60 text-sm md:text-base font-light leading-relaxed mt-4">{t.body}</p>
          <Link
            to={t.href}
            className="mt-6 inline-flex items-center gap-2 rounded-none border border-white/25 bg-white/10 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#0A0A0A]"
          >
            Get Your Seat
          </Link>
        </Card>
      ))}
    </div>
  </Section>
);

/* 10b. Travel & Stay */
export const TravelSection = () => (
  <section id="travel" className="navy-band px-10 md:px-16 py-20 md:py-28">
    <div className="max-w-[860px] mx-auto border border-white/10 bg-white/[0.04] backdrop-blur-sm px-6 py-8 md:px-10 md:py-9 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
      <div>
        <p className="text-white/45 text-[11px] font-light tracking-[0.3em] uppercase mb-3">
          Travel &amp; Stay
        </p>
        <h3 className="font-display text-xl md:text-2xl font-semibold text-white">
          Traveling to Silicon Valley?
        </h3>
        <p className="mt-2 text-white/60 text-sm md:text-base font-extralight leading-relaxed max-w-xl">
          Our group rate is fully booked. Stay at the nearby Westin San Francisco Airport, a
          short walk from the Marriott Waterfront, or book the Marriott at standard rates.
          Summit transportation departs from the Marriott Waterfront.
        </p>
      </div>
      <Link
        to="/hotels"
        className="group shrink-0 inline-flex items-center justify-between gap-6 border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-[#0A0A0A]"
      >
        Explore Accommodation &amp; Travel
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-1">
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </Link>
    </div>
  </section>
);

/* 11. Final CTA */
export const FinalCtaSection = () => (

  <Section id="join" className="text-center">
    <h2 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-white">
      Join the Summit
    </h2>
    <p className="text-white/60 text-base md:text-lg font-light leading-relaxed max-w-2xl mx-auto mt-5">
      Be part of the next generation of Poland's researchers, innovators, entrepreneurs, and industry
      leaders building lasting connections with Silicon Valley.
    </p>
    <div className="mt-9 flex flex-col sm:flex-row gap-4 justify-center">
      <Link
        to="/tickets-2"
        className="group flex items-center justify-between gap-10 h-14 px-6 border border-[#3661F6] bg-[#3661F6] transition-colors duration-300 hover:bg-[#2a4fd4] hover:border-[#2a4fd4]"
      >
        <span className="text-base font-medium tracking-wide text-white">Get a Ticket</span>
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </Link>
      <Link
        to="/partner"
        className="group flex items-center justify-between gap-10 h-14 px-6 border border-white/70 bg-transparent transition-colors duration-300 hover:bg-white"
      >
        <span className="text-base font-medium tracking-wide text-white transition-colors duration-300 group-hover:text-[#0A0A0A]">
          Partner With Us
        </span>
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-white transition-colors duration-300 group-hover:text-[#0A0A0A]">
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </svg>
      </Link>
    </div>
  </Section>
);
