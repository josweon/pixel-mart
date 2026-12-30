let templateBuilder = {};

class TemplateBuilder {
    cache = {};

    getTemplate(templateName) {
        if (this.cache[templateName]) {
            return Promise.resolve(this.cache[templateName]);
        }
        return axios.get(`templates/${templateName}.html`).then(response => {
            this.cache[templateName] = response.data;
            return response.data;
        });
    }

    render(template, value) {
        Mustache.context = {};
        return Mustache.render(template, value);
    }

    build(templateName, value, target, callback) {
        const apply = (template) => {
            try {
                const targetEl = document.getElementById(target);
                if (!targetEl) return;
                targetEl.innerHTML = this.render(template, value);
                if (callback) callback();
            } catch (e) {
                console.error(`Template render failed (${templateName}):`, e);
            }
        };

        // Render synchronously when cached to eliminate layout flicker
        if (this.cache[templateName]) {
            apply(this.cache[templateName]);
            return;
        }

        this.getTemplate(templateName).then(apply);
    }

    clear(target) {
        const targetEl = document.getElementById(target);
        if (targetEl) targetEl.innerHTML = '';
    }

    append(templateName, value, target) {
        const insert = (template) => {
            try {
                const html = this.render(template, value);
                const element = this.createElementFromHTML(html);
                const parent = document.getElementById(target);
                if (!parent || !element) return;

                parent.appendChild(element);

                if (element.classList.contains('alert')) {
                    setTimeout(() => {
                        if (element.parentNode) {
                            element.classList.add('is-leaving');
                            setTimeout(() => {
                                if (element.parentNode) {
                                    element.parentNode.removeChild(element);
                                }
                            }, 210);
                        }
                    }, 2800);
                }
            } catch (e) {
                console.error(`Template append failed (${templateName}):`, e);
            }
        };

        if (this.cache[templateName]) {
            insert(this.cache[templateName]);
            return;
        }

        this.getTemplate(templateName).then(insert);
    }

    createElementFromHTML(htmlString) {
        const div = document.createElement('div');
        div.innerHTML = htmlString.trim();
        return div.firstChild;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    templateBuilder = new TemplateBuilder();
});
