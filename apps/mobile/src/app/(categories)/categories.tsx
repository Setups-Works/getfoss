import type { CategoriesResponse } from "@getfoss/shared/api";
import { router } from "expo-router";
import { StyleSheet } from "react-native";
import { CategoryCard } from "@/components/CategoryCard";
import { Loading } from "@/components/Loading";
import { Message } from "@/components/Message";
import { Scroll } from "@/components/Scroll";
import { useApi } from "@/lib/api";

export default function Categories() {
  const { data, error, retry } = useApi<CategoriesResponse>("/api/v1/categories");
  return (
    <Scroll contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.page}>
      {!data && (error ? <Message text={error} onRetry={retry} /> : <Loading />)}
      {data?.categories.filter((x) => x.count > 0).map(({ id, count }) => (
        <CategoryCard key={id} id={id} count={count} onPress={() => router.push({ pathname: "/browse", params: { category: id } })} />
      ))}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 40 },
});
