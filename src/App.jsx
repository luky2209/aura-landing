import ChromeGrain from "./components/ChromeGrain";
import ScrollProgress from "./components/ScrollProgress";
import HeroPortal from "./components/HeroPortal";
import Manifesto from "./components/Manifesto";
import ProductTilt from "./components/ProductTilt";
import FormulaDial from "./components/FormulaDial";
import Flavors from "./components/Flavors";
import Closing from "./components/Closing";
import DynamicIsland from "./components/DynamicIsland";

export default function App() {
  return (
    <>
      <a className="skip-link" href="#manifiesto">
        Saltar al contenido
      </a>

      <ChromeGrain />
      <ScrollProgress />

      <main>
        <HeroPortal />
        <Manifesto />
        <ProductTilt />
        <FormulaDial />
        <Flavors />
        <Closing />
      </main>

      <DynamicIsland />
    </>
  );
}
