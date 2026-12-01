package com.studentmarketplace.user;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUniversityEmail(String universityEmail);

    boolean existsByUniversityEmail(String universityEmail);

    /** Search of sellers by name or faculty; pattern is already lower-case with % around it. */
    @Query("select u from User u where u.active = true and u.role = com.studentmarketplace.user.Role.STUDENT "
            + "and (lower(u.displayName) like :pattern escape '\\' or lower(u.faculty) like :pattern escape '\\') "
            + "order by u.displayName asc")
    List<User> searchSellers(@Param("pattern") String pattern, Pageable pageable);
}
