import { useEffect, useRef } from 'react';

function bindProjectFilter(root: HTMLElement) {
    const search = root.querySelector<HTMLInputElement>('#pSearch');
    const category = root.querySelector<HTMLSelectElement>('#pCat');
    const technology = root.querySelector<HTMLSelectElement>('#pTech');
    const reset = root.querySelector<HTMLButtonElement>('#pReset');
    const count = root.querySelector<HTMLElement>('#pCount');
    const empty = root.querySelector<HTMLElement>('#pEmpty');

    if (!search || !category || !technology || !reset || !count || !empty) {
        return;
    }

    const cards = Array.from(root.querySelectorAll<HTMLElement>('.p-card'));
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const filter = () => {
        const query = search.value.trim().toLocaleLowerCase('es');
        for (const card of cards) {
            const matchesSearch = card.textContent.toLocaleLowerCase('es').includes(query);
            const matchesCategory = category.value === 'all' || card.dataset.cat === category.value;
            const matchesTechnology = technology.value === 'all' || card.dataset.tech?.split(/\s+/).includes(technology.value);
            card.classList.toggle('hidden', !(matchesSearch && matchesCategory && matchesTechnology));
        }

        const visibleCount = cards.filter((card) => !card.classList.contains('hidden')).length;
        count.textContent = String(visibleCount);
        empty.classList.toggle('hidden', visibleCount > 0);
    };

    search.addEventListener('input', filter, options);
    category.addEventListener('change', filter, options);
    technology.addEventListener('change', filter, options);
    reset.addEventListener('click', () => {
        search.value = '';
        category.value = 'all';
        technology.value = 'all';
        filter();
        search.focus();
    }, options);

    return () => controller.abort();
}

function bindContactForm(root: HTMLElement) {
    const form = root.querySelector<HTMLFormElement>('form[data-atlas-contact]');
    const status = root.querySelector<HTMLElement>('[data-atlas-contact-status]');

    if (!form || !status) {
        return;
    }

    const controller = new AbortController();
    const submit = form.querySelector<HTMLButtonElement>('button[type=submit]');
    const fields = Array.from(form.querySelectorAll<HTMLElement>('[name]:not([name=_hp_check])'));
    const announce = (message: string) => {
        status.textContent = message;
        status.focus();
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (form.getAttribute('aria-busy') === 'true') {
            return;
        }

        fields.forEach((field) => field.removeAttribute('aria-invalid'));
        form.setAttribute('aria-busy', 'true');
        if (submit) {
            submit.disabled = true;
        }
        status.textContent = 'Enviando mensaje…';

        try {
            const xsrf = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)?.[1];
            const response = await fetch('/contact/send', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    ...(xsrf ? { 'X-XSRF-TOKEN': decodeURIComponent(xsrf) } : {}),
                },
                body: new FormData(form),
                signal: controller.signal,
            });
            const result = await response.json();
            if (response.status === 422 && result.errors) {
                const invalid = Object.keys(result.errors);
                fields.filter((field) => invalid.includes(field.getAttribute('name') ?? '')).forEach((field) => field.setAttribute('aria-invalid', 'true'));
                announce(`Revisa el formulario. ${Object.values(result.errors).flat().join(' ')}`);
            } else if (response.ok && result.status === 'success') {
                form.reset();
                announce(result.message || 'Tu mensaje fue recibido.');
            } else {
                announce('No pudimos enviar tu mensaje. Inténtalo de nuevo o utiliza otro medio de contacto.');
            }
        } catch {
            if (!controller.signal.aborted) {
                announce('No pudimos enviar tu mensaje. Inténtalo de nuevo o utiliza otro medio de contacto.');
            }
        } finally {
            form.removeAttribute('aria-busy');
            if (submit) {
                submit.disabled = false;
            }
        }
    }, { signal: controller.signal });

    return () => controller.abort();
}

export function PublishedHtml({ html, className = 'prose prose-slate max-w-none' }: { html: string; className?: string }) {
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = container.current;
        if (!root) {
            return;
        }

        const releaseProjectFilter = bindProjectFilter(root);
        const releaseContactForm = bindContactForm(root);
        const wrappers = Array.from(root.querySelectorAll('table'), (table) => {
            const caption = table.caption?.textContent?.trim();
            const wrapper = document.createElement('div');
            wrapper.className = 'atlas-content-table';
            table.before(wrapper);
            wrapper.append(table);
            const observer = new ResizeObserver(() => {
                if (wrapper.scrollWidth > wrapper.clientWidth + 1) {
                    wrapper.tabIndex = 0;
                    wrapper.setAttribute('role', 'region');
                    wrapper.setAttribute('aria-label', caption || 'Tabla desplazable');
                } else {
                    wrapper.removeAttribute('tabindex');
                    wrapper.removeAttribute('role');
                    wrapper.removeAttribute('aria-label');
                }
            });
            observer.observe(wrapper);
            observer.observe(table);
            return () => {
                observer.disconnect();
                wrapper.replaceWith(table);
            };
        });

        return () => {
            releaseProjectFilter?.();
            releaseContactForm?.();
            wrappers.forEach((release) => release());
        };
    }, [html]);

    return <div ref={container} className={`atlas-editorial-content ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
