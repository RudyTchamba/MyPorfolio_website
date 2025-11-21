/*=============== TEXT ROTATION & GLITCH EFFECT ===============*/
document.addEventListener('DOMContentLoaded', () => {
    const textSets = document.querySelectorAll('.text-set');
    let currentIndex = 0;
    let isAnimating = false;

    function wrapTextInSpans(element) {
        const text = element.textContent;
        element.innerHTML = text.split('').map((char, i) =>
            `<span class="char" style="animation-delay: ${i * 0.05}s">${char === ' ' ? '&nbsp;' : char}</span>`
        ).join('');
    }

    function animateTextIn(textSet) {
        const glitchText = textSet.querySelector('.glitch-text');
        const subtitle = textSet.querySelector('.subtitle');

        if (glitchText) {
            // Wrap text in spans for animation
            wrapTextInSpans(glitchText);

            // Update data attribute for glitch effect
            glitchText.setAttribute('data-text', glitchText.textContent);
        }

        // Show subtitle after main text
        if (subtitle) {
            setTimeout(() => {
                subtitle.classList.add('visible');
            }, 800);
        }
    }

    function animateTextOut(textSet) {
        const chars = textSet.querySelectorAll('.char');
        const subtitle = textSet.querySelector('.subtitle');

        // Animate characters out
        chars.forEach((char, i) => {
            char.style.animationDelay = `${i * 0.02}s`;
            char.classList.add('out');
        });

        // Hide subtitle
        if (subtitle) {
            subtitle.classList.remove('visible');
        }
    }

    function rotateText() {
        if (isAnimating || textSets.length === 0) return;
        isAnimating = true;

        const currentSet = textSets[currentIndex];
        const nextIndex = (currentIndex + 1) % textSets.length;
        const nextSet = textSets[nextIndex];

        // Animate out current text
        animateTextOut(currentSet);

        // After out animation, switch sets
        setTimeout(() => {
            currentSet.classList.remove('active');
            nextSet.classList.add('active');
            animateTextIn(nextSet);

            currentIndex = nextIndex;
            isAnimating = false;
        }, 600);
    }

    // Initialize first text set
    if (textSets.length > 0) {
        textSets[0].classList.add('active');
        animateTextIn(textSets[0]);

        // Start rotation after initial display
        setTimeout(() => {
            setInterval(rotateText, 5000); // Change every 5 seconds
        }, 4000);
    }
});
