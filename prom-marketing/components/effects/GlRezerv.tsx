"use client";
import { Component, type ReactNode } from "react";

/** Има ли браузърът WebGL: пита се веднъж, пробният контекст се освобождава. */
let imaWebGL: boolean | null = null;
function proveriWebGL(): boolean {
  if (imaWebGL === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      imaWebGL = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      imaWebGL = false;
    }
  }
  return imaWebGL;
}

/**
 * Резерв при отказ на WebGL: 3D ядрото изчезва, отдолу остава лекото
 * изображение, страницата продължава.
 *
 * Двете проверки са за два различни отказа: липсващ WebGL (fiber хвърля
 * грешката асинхронно и граница на React не я хваща, затова питаме преди
 * монтирането) и грешка при рисуването на самата сцена (хваща я границата).
 */
export class GlRezerv extends Component<{ children: ReactNode; onGreshka?: () => void }, { pokazhi: boolean }> {
  state = { pokazhi: false };

  static getDerivedStateFromError() {
    return { pokazhi: false };
  }

  componentDidMount() {
    if (proveriWebGL()) this.setState({ pokazhi: true });
    else this.props.onGreshka?.();
  }

  componentDidCatch() {
    this.props.onGreshka?.();
  }

  render() {
    return this.state.pokazhi ? this.props.children : null;
  }
}
