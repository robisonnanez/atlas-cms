function channels(color: string) {
    const hex = color.replace(/^#/, '');
    const normalized = hex.length === 3 ? [...hex].map((channel) => channel.repeat(2)).join('') : hex;
    const safe = /^[\da-f]{6}$/i.test(normalized) ? normalized : '0369a1';

    return [0, 2, 4].map((offset) => Number.parseInt(safe.slice(offset, offset + 2), 16));
}

function luminance(rgb: number[]) {
    const [r, g, b] = rgb.map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });

    return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export function badgeColors(backgroundColor: string) {
    const rgb = channels(backgroundColor);

    return {
        backgroundColor: `rgb(${rgb.join(', ')})`,
        color: luminance(rgb) >= 0.179 ? '#000' : '#fff',
    };
}

export function readableAccent(color: string) {
    let rgb = channels(color);

    while (luminance(rgb) > 0.13) {
        rgb = rgb.map((channel) => Math.floor(channel * 0.9));
    }

    return `rgb(${rgb.join(', ')})`;
}

export function readableDarkAccent(color: string) {
    let rgb = channels(color);
    while (luminance(rgb) < 0.52) {
        rgb = rgb.map((channel) => Math.ceil(channel + (255 - channel) * 0.14));
    }

    return `rgb(${rgb.join(', ')})`;
}
