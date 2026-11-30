
import { supabase } from "./authService";

// Get all reviews for a product with pagination
export const getProductReviews = async (
    productId,
    page = 1,
    pageSize = 5
) => {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await supabase
        .from("reviews")
        .select("*", { count: "exact" })
        .eq("product_id", productId)
        .order("created_at", { ascending: false })
        .range(from, to);

    if (error) throw error;

    return {
        reviews: data || [],
        total: count || 0
    };
};


// Get the current user's review for a product
export const getMyProductReview = async (productId) => {

    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) return null;

    const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", productId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) throw error;

    return data;
};


// Validate review information
const validateReview = (rating, comment) => {

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error("Please select a rating between 1 and 5.");
    }

    const cleanComment = comment.trim();

    if (!cleanComment) {
        throw new Error("Please write your review.");
    }

    if (cleanComment.length > 2000) {
        throw new Error("Review cannot exceed 2000 characters.");
    }

    return cleanComment;
};


// Submit a NEW review only
export const submitReview = async (
    productId,
    rating,
    comment
) => {

    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
        throw new Error("Please sign in to write a review.");
    }

    const cleanComment = validateReview(rating, comment);

    const displayName =
        user.user_metadata?.name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Customer";

    // Insert only. Never overwrite an existing review.
    const { data, error } = await supabase
        .from("reviews")
        .insert({
            product_id: productId,
            user_id: user.id,
            display_name: displayName,
            rating,
            comment: cleanComment
        })
        .select()
        .single();

    if (error) {

        // Handle duplicate review
        if (error.code === "23505") {
            throw new Error(
                "You have already reviewed this product. Please edit your existing review."
            );
        }

        throw error;
    }

    return data;
};


// Update an EXISTING review only
export const updateReview = async (
    reviewId,
    rating,
    comment
) => {

    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
        throw new Error("Please sign in to edit your review.");
    }

    const cleanComment = validateReview(rating, comment);

    const { data, error } = await supabase
        .from("reviews")
        .update({
            rating,
            comment: cleanComment
        })
        .eq("id", reviewId)
        .eq("user_id", user.id)
        .select()
        .maybeSingle();

    if (error) throw error;

    if (!data) {
        throw new Error(
            "Review not found or you are not authorized to edit it."
        );
    }

    return data;
};


// Delete your own review
export const deleteReview = async (reviewId) => {

    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
        throw new Error("Please sign in.");
    }

    const { data, error } = await supabase
        .from("reviews")
        .delete()
        .eq("id", reviewId)
        .eq("user_id", user.id)
        .select();

    if (error) throw error;

    if (!data || data.length === 0) {
        throw new Error(
            "Review not found or you are not authorized to delete it."
        );
    }
};


// Get rating distribution
export const getRatingDistribution = async (productId) => {

    const { data, error } = await supabase
        .from("reviews")
        .select("rating")
        .eq("product_id", productId);

    if (error) throw error;

    const distribution = {
        1: 0,
        2: 0,
        3: 0,
        4: 0,
        5: 0
    };

    data.forEach((review) => {
        distribution[review.rating]++;
    });

    const total = data.length;

    return Object.fromEntries(
        Object.entries(distribution).map(([star, count]) => [
            star,
            {
                count,
                percentage: total
                    ? Math.round((count / total) * 100)
                    : 0
            }
        ])
    );
};
