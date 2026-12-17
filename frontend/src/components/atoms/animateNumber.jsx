import { useEffect, useRef, useState } from "react";
import { useInView, useMotionValue, useSpring } from "motion/react";

function AnimatedNumber({ value, prefix = "", suffix = "", duration = 1.4 }) {
  const ref = useRef(null);
  // Solo margen vertical: con margen lateral, un número pegado al borde
  // (tarjeta central en móvil) nunca entraba en vista y se quedaba en 0.
  const isInView = useInView(ref, { once: true, margin: "0px 0px -60px 0px" });

  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, {
    duration: duration * 1000,
    bounce: 0,
  });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (isInView) motionValue.set(value);
  }, [isInView, value, motionValue]);

  useEffect(() => {
    return springValue.on("change", (latest) => {
      setDisplay(Math.floor(latest));
    });
  }, [springValue]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString("es-ES")}
      {suffix}
    </span>
  );
}

export { AnimatedNumber };