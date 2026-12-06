import { describe, it, expect, afterEach, vi } from "vitest";
import { mount } from "@vue/test-utils";
import TheHeader from "../TheHeader.vue";

// Экранную клавиатуру в jsdom не увидеть, но у неё есть прямой признак:
// пока поле поиска в фокусе, телефон держит клавиатуру открытой, а blur() её
// закрывает. Поэтому проверяем, у кого сейчас фокус (document.activeElement).

let wrapper;

function mountHeader() {
  // attachTo нужен, потому что фокус в jsdom работает только у элементов,
  // которые лежат в document.
  wrapper = mount(TheHeader, { attachTo: document.body });
  return wrapper;
}

const searchInput = () => wrapper.find('input[type="text"]').element;
const sortSelect = () => wrapper.find("select").element;
// Касание пальцем: браузер шлёт pointerdown на элемент под пальцем.
const touch = (element) => element.dispatchEvent(new Event("pointerdown", { bubbles: true }));

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
});

describe("TheHeader: поле поиска и клавиатура", () => {
  it("просит у телефона клавиатуру с клавишей «Найти»", () => {
    mountHeader();
    expect(searchInput().getAttribute("enterkeyhint")).toBe("search");
    expect(searchInput().getAttribute("inputmode")).toBe("search");
  });

  it("по Enter («Найти» на клавиатуре) снимает фокус, клавиатура закрывается", async () => {
    mountHeader();
    searchInput().focus();
    expect(document.activeElement).toBe(searchInput());

    await wrapper.find('input[type="text"]').trigger("keydown", { key: "Enter" });

    expect(document.activeElement).not.toBe(searchInput());
  });

  it("другие клавиши фокус не трогают, пока вводишь запрос", async () => {
    mountHeader();
    searchInput().focus();

    await wrapper.find('input[type="text"]').trigger("keydown", { key: "a" });

    expect(document.activeElement).toBe(searchInput());
  });

  it("касание вне поля (например, по каталогу) закрывает клавиатуру", () => {
    mountHeader();
    searchInput().focus();

    touch(document.body);

    expect(document.activeElement).not.toBe(searchInput());
  });

  it("касание самого поля или его рамки клавиатуру не закрывает", () => {
    mountHeader();
    searchInput().focus();

    touch(searchInput());
    touch(wrapper.find(".search-wrap").element);

    expect(document.activeElement).toBe(searchInput());
  });

  it("касание вне поля не отбирает фокус у другого элемента", () => {
    mountHeader();
    sortSelect().focus();

    touch(document.body);

    expect(document.activeElement).toBe(sortSelect());
  });

  it("ввод запроса по-прежнему обновляет поиск", async () => {
    mountHeader();

    await wrapper.find('input[type="text"]').setValue("адвент");

    expect(wrapper.emitted("update:search")[0]).toEqual(["адвент"]);
  });

  it("при удалении компонента слушатель касаний со страницы снимается", () => {
    const removeSpy = vi.spyOn(document, "removeEventListener");
    mountHeader();

    wrapper.unmount();
    wrapper = undefined;

    expect(removeSpy).toHaveBeenCalledWith("pointerdown", expect.any(Function));
    removeSpy.mockRestore();
  });
});
