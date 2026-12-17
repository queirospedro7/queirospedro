import { reduced } from '../shared/motion'
import gsap from 'gsap'
import './profile.css'

export function setupProfile() {
  if (reduced) return () => {}
  const sequence = gsap
    .timeline({ paused: true, defaults: { ease: 'power2.out' } })
    .fromTo(
      '.bioHead',
      { '--line': 0, opacity: 0 },
      { '--line': 1, opacity: 1, duration: 0.64 },
      0,
    )
    .from(
      '.bioName h2>span>span',
      { yPercent: 115, opacity: 0, duration: 0.52, stagger: 0.09 },
      0.07,
    )
    .from('.bioName p', { y: 15, opacity: 0, duration: 0.36 }, 0.43)
    .from(
      '.bioStory > *',
      { opacity: 0, y: 26, stagger: 0.105, duration: 0.42 },
      0.26,
    )
  return (scroll, start) => {
    const top = start - scroll
    const progress = Math.max(
      0,
      Math.min(1, (innerHeight - top) / (innerHeight * 0.94)),
    )
    if (sequence.progress() !== progress) sequence.progress(progress)
  }
}
