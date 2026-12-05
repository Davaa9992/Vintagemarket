import { redirect } from "next/navigation";

/** Хуучин «Миний борлуулалт» хаяг: одоо «Миний бараа»-ны «Зарагдсан» таб */
export default function MySales() {
  redirect("/seller/products?tab=sold");
}
