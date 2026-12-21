# Optional, explicit measurement for trusted targets stores. The extension
# reads only the resulting name/hash/type table and never loads the objects.
tarborist_object_type <- function(object) {
  if (inherits(object, "tbl_df")) return("tibble")
  if (inherits(object, "data.frame")) return("data.frame")
  if (is.object(object) || !is.null(dim(object))) return("class")
  type <- typeof(object)
  if (identical(type, "double")) return("numeric")
  if (type %in% c("list", "integer", "character", "logical")) return(type)
  NA_character_
}

tarborist_record_object_types <- function(names, store = "_targets") {
  stopifnot(is.character(names), length(names) > 0L, !anyNA(names),
            !any(grepl("[\t\r\n]", names)))
  before <- targets::tar_meta(fields = c(data, type, repository), store = store)
  rows <- lapply(unique(names), function(name) {
    index <- match(name, before$name)
    if (is.na(index) || !isTRUE(before$type[[index]] == "stem") ||
        !isTRUE(before$repository[[index]] == "local")) {
      return(NULL)
    }
    hash <- before$data[[index]]
    if (is.na(hash) || !grepl("^[[:alnum:]]+$", hash)) return(NULL)
    tryCatch({
      object <- targets::tar_read_raw(name, store = store)
      type <- tarborist_object_type(object)
      if (is.na(type)) return(NULL)
      class_name <- class(object)[[1L]]
      if (grepl("[[:cntrl:]]", class_name)) class_name <- ""
      data.frame(name = name, hash = hash, type = type, class_name = class_name)
    }, error = function(error) NULL)
  })
  result <- do.call(rbind, rows)
  if (is.null(result)) {
    return(invisible(data.frame(name = character(), hash = character(), type = character(), class_name = character())))
  }
  after <- targets::tar_meta(fields = data, store = store)
  hashes <- after$data[match(result$name, after$name)]
  result <- result[which(result$hash == hashes), , drop = FALSE]
  if (!nrow(result)) return(invisible(result))

  destination <- file.path(store, "meta", "tarborist_object_types")
  previous <- NULL
  size <- file.info(destination)$size
  if (isTRUE(size <= 2 * 1024^2)) {
    previous <- tryCatch(utils::read.delim(destination, colClasses = "character", quote = "",
                                           na.strings = NULL), error = function(error) NULL)
  }
  if (identical(base::names(previous), c("name", "hash", "type"))) previous$class_name <- ""
  if (identical(base::names(previous), base::names(result))) {
    hashes <- after$data[match(previous$name, after$name)]
    previous <- previous[which(previous$hash == hashes & !previous$name %in% result$name), , drop = FALSE]
    previous <- previous[!duplicated(previous$name), , drop = FALSE]
  } else {
    previous <- NULL
  }
  temporary <- tempfile(pattern = ".tarborist-types-", tmpdir = dirname(destination))
  on.exit(unlink(temporary), add = TRUE)
  utils::write.table(rbind(previous, result), temporary, sep = "\t", quote = FALSE, row.names = FALSE)
  if (!file.rename(temporary, destination)) stop("Could not publish the tarborist object-type cache.")
  invisible(result)
}
