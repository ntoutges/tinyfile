const $ = document.querySelector.bind(document);
declare const io: () => any;

const socket = io();

const templates = ($("#progress-template") as HTMLTemplateElement).content;

const fileInput = $("#file-input")! as HTMLInputElement;
fileInput.addEventListener("input", (event) => {
    // @ts-ignore
    const files = event.target.files as FileList;

    for (const file of files) {
        upload(file);
    }

    fileInput.value = "";
});

function upload(file: File) {
    // Create loading bar
    const clone = templates
        .querySelector(".progress-item")!
        .cloneNode(true) as HTMLElement;

    const bar = clone.querySelector(".progress-bar") as HTMLElement;
    const text = clone.querySelector(".progress-text") as HTMLElement;
    const name = clone.querySelector(".file-name") as HTMLElement;

    name.textContent = file.name;

    $(".upload-progress")!.append(clone);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (e) => {
        if (!e.lengthComputable) return;

        const percent = (e.loaded / e.total) * 100;
        bar.style.width = `${percent}%`;
        text.textContent = `${percent.toFixed(0)}%`;
    };

    xhr.onload = () => {
        text.textContent = "Done!";

        // Remove progress bar once finished
        setTimeout(() => {
            clone.remove();
        }, 1000);
    };

    // Send data
    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
}

// Initially populate files
fetch("/api/files")
    .then((f) => f.text())
    .then((files) => {
        const filenames = JSON.parse(files);

        for (const filename of filenames) {
            renderFile(filename);
        }
    });

function renderFile(filename: string) {
    // Ignore if duplicate
    if (
        $(".files")!.querySelector(
            `[data-name="${filename.replace(/\"/g, '\\"')}"]`
        )
    )
        return;

    const clone = templates
        .querySelector(".download")!
        .cloneNode(true) as HTMLAnchorElement;
    const name = clone.querySelector(".name") as HTMLElement;
    clone.dataset.name = filename;

    clone.href = `/api/file/${encodeURIComponent(filename)}`;
    name.textContent = filename;

    $(".files")!.append(clone);
}

socket.on("file:new", (filename: string) => {
    renderFile(filename);
});
